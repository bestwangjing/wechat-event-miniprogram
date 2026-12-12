/**
 * 小程序代码静态校验
 * 检查项：
 *  1. 所有 .js 语法可解析
 *  2. app.json 里声明的页面文件齐全（js/wxml/wxss/json）
 *  3. wxml 里引用的 bindtap/bindinput 等事件处理函数在对应 js 中存在
 *  4. wxml 里引用的 data 字段在主 js 的 data 中有定义（粗检）
 *  5. require 的本地模块路径存在
 */
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.resolve(__dirname, '../miniprogram');
let errors = [];
let warnings = [];
let checked = 0;

function err(msg) {
  errors.push(msg);
}
function warn(msg) {
  warnings.push(msg);
}

/* ---------- 1. 语法检查 ---------- */
function walk(dir, out = []) {
  for (const name of fs.readdirSync(dir)) {
    if (name === 'node_modules' || name.startsWith('.')) continue;
    const p = path.join(dir, name);
    const st = fs.statSync(p);
    if (st.isDirectory()) walk(p, out);
    else out.push(p);
  }
  return out;
}

const files = walk(ROOT);
const jsFiles = files.filter(f => f.endsWith('.js'));

for (const f of jsFiles) {
  const code = fs.readFileSync(f, 'utf8');
  try {
    new vm.Script(code, { filename: f });
    checked++;
  } catch (e) {
    err(`[语法] ${path.relative(ROOT, f)}: ${e.message}`);
  }
}

/* ---------- 2. app.json 页面文件齐全 ---------- */
const appJson = JSON.parse(fs.readFileSync(path.join(ROOT, 'app.json'), 'utf8'));
for (const page of appJson.pages) {
  for (const ext of ['js', 'wxml', 'wxss', 'json']) {
    const p = path.join(ROOT, `${page}.${ext}`);
    if (!fs.existsSync(p)) {
      // wxss 允许缺省
      if (ext === 'wxss') warn(`[缺文件] ${page}.wxss 不存在（可选）`);
      else err(`[缺文件] ${page}.${ext} 不存在`);
    }
  }
}

/* ---------- 3. 事件处理函数存在性 ---------- */
const EVENT_RE = /\b(?:bind|catch|capture-bind|capture-catch)[:a-z]*\s*=\s*"([A-Za-z_$][\w$]*)"/g;

for (const page of appJson.pages) {
  const wxmlPath = path.join(ROOT, `${page}.wxml`);
  const jsPath = path.join(ROOT, `${page}.js`);
  if (!fs.existsSync(wxmlPath) || !fs.existsSync(jsPath)) continue;

  const wxml = fs.readFileSync(wxmlPath, 'utf8');
  const js = fs.readFileSync(jsPath, 'utf8');

  const handlers = new Set();
  let m;
  while ((m = EVENT_RE.exec(wxml)) !== null) handlers.add(m[1]);

  for (const h of handlers) {
    // 方法定义形如 `h(e) {` 或 `h: function` 或 `h: (` 或 `async h(`
    const re = new RegExp(`(?:^|[\\s,{])(?:async\\s+)?${h}\\s*[:(]`, 'm');
    if (!re.test(js)) {
      err(`[事件] ${page}.wxml 绑定了 ${h}，但 ${page}.js 中没有该方法`);
    }
  }
}

/* ---------- 4. require 路径存在 ---------- */
const REQ_RE = /require\(\s*['"](\.[^'"]+)['"]\s*\)/g;
for (const f of jsFiles) {
  const code = fs.readFileSync(f, 'utf8');
  let m;
  while ((m = REQ_RE.exec(code)) !== null) {
    const target = path.resolve(path.dirname(f), m[1]);
    const cands = [target, `${target}.js`, path.join(target, 'index.js')];
    if (!cands.some(c => fs.existsSync(c))) {
      err(`[引用] ${path.relative(ROOT, f)} 引用了不存在的模块 ${m[1]}`);
    }
  }
}

/* ---------- 5. wxml 数据字段粗检 ---------- */
for (const page of appJson.pages) {
  const wxmlPath = path.join(ROOT, `${page}.wxml`);
  const jsPath = path.join(ROOT, `${page}.js`);
  if (!fs.existsSync(wxmlPath) || !fs.existsSync(jsPath)) continue;

  const js = fs.readFileSync(jsPath, 'utf8');
  const dataMatch = js.match(/data\s*:\s*\{/);
  if (!dataMatch) continue;

  // 提取 data 块里的顶层 key
  const start = js.indexOf('{', dataMatch.index + dataMatch[0].length - 1);
  let depth = 0;
  let end = start;
  for (let i = start; i < js.length; i++) {
    if (js[i] === '{') depth++;
    else if (js[i] === '}') {
      depth--;
      if (depth === 0) {
        end = i;
        break;
      }
    }
  }
  const dataBlock = js.slice(start + 1, end);
  const keys = new Set();
  const keyRe = /(?:^|\n)\s*([A-Za-z_$][\w$]*)\s*:/g;
  let km;
  while ((km = keyRe.exec(dataBlock)) !== null) keys.add(km[1]);

  // 收集 setData 里出现的字段
  const setDataRe = /setData\(\s*\{([\s\S]*?)\}\s*\)/g;
  let sm;
  while ((sm = setDataRe.exec(js)) !== null) {
    const body = sm[1];
    const fRe = /['"`]?([A-Za-z_$][\w$]*)['"`]?\s*:/g;
    let fm;
    while ((fm = fRe.exec(body)) !== null) keys.add(fm[1]);
  }

  // wxml 里 {{ }} 用到的顶层变量
  const wxml = fs.readFileSync(wxmlPath, 'utf8');
  const used = new Set();
  const exprRe = /\{\{([\s\S]*?)\}\}/g;
  let em;
  while ((em = exprRe.exec(wxml)) !== null) {
    let expr = em[1];
    // 去掉字符串字面量（'...' / "..." / `...`）
    expr = expr.replace(/'[^']*'/g, ' ').replace(/"[^"]*"/g, ' ').replace(/`[^`]*`/g, ' ');
    // 取标识符，排除紧跟在 . 后面的属性名
    const idRe = /(^|[^.\w$])([A-Za-z_$][\w$]*)/g;
    let im;
    while ((im = idRe.exec(expr)) !== null) {
      const id = im[2];
      if (['true', 'false', 'null', 'undefined'].includes(id)) continue;
      used.add(id);
    }
  }

  // wx:for 的 item/index 是局部变量，排除
  const localVars = new Set(['item', 'index', 'true', 'false', 'null', 'undefined']);
  const forRe = /wx:for-item\s*=\s*"(\w+)"/g;
  let frm;
  while ((frm = forRe.exec(wxml)) !== null) localVars.add(frm[1]);
  const forIdxRe = /wx:for-index\s*=\s*"(\w+)"/g;
  while ((frm = forIdxRe.exec(wxml)) !== null) localVars.add(frm[1]);

  for (const u of used) {
    if (localVars.has(u)) continue;
    if (!keys.has(u)) {
      warn(`[数据] ${page}.wxml 用到 {{${u}}}，但 ${page}.js 的 data 中没有定义`);
    }
  }
}

/* ---------- 输出 ---------- */
console.log(`\n小程序静态校验（${jsFiles.length} 个 js 文件，语法通过 ${checked} 个）\n`);

if (warnings.length) {
  console.log(`警告 ${warnings.length} 条：`);
  warnings.forEach(w => console.log(`  ! ${w}`));
  console.log('');
}

if (errors.length) {
  console.log(`错误 ${errors.length} 条：`);
  errors.forEach(e => console.log(`  ✗ ${e}`));
  console.log('');
  process.exit(1);
}

console.log('✓ 未发现致命问题\n');
