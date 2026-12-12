import { Router, type Request, type Response } from 'express';
import { APIS, ERROR_CODES, GROUPS } from './api-spec';

export const docsRouter = Router();

const METHOD_COLOR: Record<string, string> = {
  GET: '#0ea5e9',
  POST: '#07c160',
  PATCH: '#f59e0b',
  DELETE: '#ef4444',
};

function esc(s: string): string {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/** 极简 markdown：只处理 **粗体** 和换行 */
function md(s: string): string {
  return esc(s)
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\n/g, '<br/>');
}

function renderParams(params: any[] | undefined): string {
  if (!params || !params.length) return '';
  const rows = params
    .map(p => {
      const req = p.required ? '<span class="req">必填</span>' : '';
      const enumStr = p.enum
        ? `<div class="enum">可选值：${p.enum.map((e: string) => `<code>${esc(e)}</code>`).join(' ')}</div>`
        : '';
      const inLabel = { path: '路径', query: '查询', body: '请求体', header: '请求头' }[p.in as string] || p.in;
      return `<tr>
        <td><code class="pname">${esc(p.name)}</code>${req}</td>
        <td><span class="ptype">${esc(p.type)}</span><div class="pin">${inLabel}</div></td>
        <td>${md(p.desc)}${enumStr}</td>
      </tr>`;
    })
    .join('');
  return `
    <div class="block">
      <div class="block-h">参数</div>
      <table class="param-table">
        <thead><tr><th style="width:190px">名称</th><th style="width:130px">类型</th><th>说明</th></tr></thead>
        <tbody>${rows}</tbody>
      </table>
    </div>`;
}

function renderJsonBlock(title: string, json: string | undefined, id: string): string {
  if (!json) return '';
  return `
    <div class="block">
      <div class="block-h">${title}
        <button class="copy-btn" data-copy="${id}">复制</button>
        ${title.includes('请求') ? '<button class="copy-btn try-btn" data-try="' + id + '">发送</button>' : ''}
      </div>
      <pre class="code" id="${id}">${esc(json)}</pre>
    </div>`;
}

function renderApi(api: any, idx: number): string {
  const color = METHOD_COLOR[api.method] || '#666';
  const bodyId = `body-${idx}`;
  const resId = `res-${idx}`;
  const authBadge = api.auth
    ? '<span class="badge auth">需登录</span>'
    : '<span class="badge public">公开</span>';

  return `
  <div class="api-card" id="api-${idx}" data-group="${esc(api.group)}" data-search="${esc(
    (api.path + ' ' + api.title + ' ' + api.desc).toLowerCase()
  )}">
    <div class="api-head">
      <span class="method" style="background:${color}">${api.method}</span>
      <code class="path">${esc(api.path)}</code>
      <span class="api-title">${esc(api.title)}</span>
      ${authBadge}
    </div>
    <div class="api-body">
      <p class="desc">${md(api.desc)}</p>
      ${renderParams(api.params)}
      ${renderJsonBlock('请求体示例', api.bodyExample, bodyId)}
      ${renderJsonBlock('响应示例', api.responseExample, resId)}
    </div>
  </div>`;
}

function renderPage(baseUrl: string): string {
  const total = APIS.length;

  const navItems = GROUPS.map(g => {
    const count = APIS.filter(a => a.group === g).length;
    if (!count) return '';
    return `<a class="nav-item" href="#group-${encodeURIComponent(g)}">
      <span>${esc(g)}</span><span class="nav-count">${count}</span>
    </a>`;
  }).join('');

  let apiIdx = 0;
  const sections = GROUPS.map(g => {
    const list = APIS.filter(a => a.group === g);
    if (!list.length) return '';
    const cards = list
      .map(a => {
        const html = renderApi(a, apiIdx);
        apiIdx++;
        return html;
      })
      .join('');
    return `<section class="group" id="group-${encodeURIComponent(g)}">
      <h2 class="group-h">${esc(g)}<span class="group-count">${list.length}</span></h2>
      ${cards}
    </section>`;
  }).join('');

  const errRows = ERROR_CODES.map(
    e => `<tr><td><code>${e.code}</code></td><td><code class="ename">${esc(e.name)}</code></td><td>${esc(e.desc)}</td></tr>`
  ).join('');

  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8"/>
<meta name="viewport" content="width=device-width,initial-scale=1"/>
<title>趣聚 API 文档</title>
<style>
:root{
  --green:#07c160; --bg:#f7f8fa; --card:#fff; --text:#1f2328; --text2:#57606a;
  --line:#e5e7eb; --code-bg:#f6f8fa; --radius:10px;
}
*{box-sizing:border-box}
body{
  margin:0;background:var(--bg);color:var(--text);
  font-family:-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif;
  font-size:14px;line-height:1.6;
}
/* 顶栏 */
.topbar{
  position:sticky;top:0;z-index:50;background:#fff;border-bottom:1px solid var(--line);
  padding:0 28px;height:60px;display:flex;align-items:center;gap:14px;
}
.logo{
  width:34px;height:34px;border-radius:9px;flex-shrink:0;
  background:linear-gradient(135deg,#07c160,#03a9f4);color:#fff;
  display:flex;align-items:center;justify-content:center;font-weight:700;font-size:13px;
}
.topbar h1{font-size:16px;margin:0;font-weight:600}
.topbar .sub{font-size:12px;color:var(--text2);margin-left:2px}
.top-right{margin-left:auto;display:flex;align-items:center;gap:10px}
.search{
  width:240px;height:34px;border:1px solid var(--line);border-radius:17px;
  padding:0 14px;font-size:13px;outline:none;font-family:inherit;background:#fafbfc;
}
.search:focus{border-color:var(--green);background:#fff}
.token-input{
  width:200px;height:34px;border:1px solid var(--line);border-radius:17px;
  padding:0 14px;font-size:12px;outline:none;font-family:inherit;background:#fafbfc;
}
.token-input:focus{border-color:var(--green);background:#fff}

/* 布局 */
.layout{display:flex;max-width:1400px;margin:0 auto;gap:28px;padding:24px 28px 80px}
.side{width:200px;flex-shrink:0}
.side-inner{position:sticky;top:84px}
.nav-item{
  display:flex;align-items:center;justify-content:space-between;
  padding:8px 12px;border-radius:8px;color:var(--text2);text-decoration:none;
  font-size:13.5px;margin-bottom:2px;
}
.nav-item:hover{background:#eef0f3;color:var(--text)}
.nav-count{
  font-size:11px;background:#eef0f3;color:var(--text2);
  padding:1px 7px;border-radius:9px;
}
.main{flex:1;min-width:0}

/* 概览 */
.overview{
  background:var(--card);border-radius:var(--radius);padding:20px 24px;
  border:1px solid var(--line);margin-bottom:22px;
}
.overview h2{margin:0 0 12px;font-size:15px;font-weight:600}
.meta-grid{display:flex;flex-wrap:wrap;gap:28px}
.meta-item .k{font-size:12px;color:var(--text2);margin-bottom:3px}
.meta-item .v{font-size:14px;font-weight:500;font-family:ui-monospace,Menlo,monospace}
.meta-item .v.green{color:var(--green)}

/* 分组 */
.group{margin-bottom:34px}
.group-h{
  font-size:17px;font-weight:600;margin:0 0 14px;padding-bottom:9px;
  border-bottom:2px solid var(--line);display:flex;align-items:center;gap:9px;
}
.group-count{
  font-size:12px;font-weight:400;color:var(--text2);
  background:#eef0f3;padding:1px 8px;border-radius:9px;
}

/* 接口卡片 */
.api-card{
  background:var(--card);border:1px solid var(--line);border-radius:var(--radius);
  margin-bottom:14px;overflow:hidden;transition:border-color .15s;
}
.api-card:hover{border-color:#d0d7de}
.api-card.hide{display:none}
.api-head{
  display:flex;align-items:center;gap:11px;padding:14px 18px;
  cursor:pointer;user-select:none;flex-wrap:wrap;
}
.api-head:hover{background:#fafbfc}
.method{
  color:#fff;font-size:11px;font-weight:700;padding:3px 9px;border-radius:5px;
  letter-spacing:.4px;flex-shrink:0;font-family:ui-monospace,Menlo,monospace;
  min-width:52px;text-align:center;
}
.path{
  font-family:ui-monospace,Menlo,Consolas,monospace;font-size:13.5px;
  color:var(--text);font-weight:500;
}
.api-title{font-size:13px;color:var(--text2)}
.badge{
  font-size:11px;padding:2px 8px;border-radius:9px;margin-left:auto;flex-shrink:0;
}
.badge.auth{background:rgba(245,158,11,.12);color:#b45309}
.badge.public{background:rgba(7,193,96,.1);color:#04794a}

.api-body{display:none;padding:0 18px 18px;border-top:1px solid var(--line)}
.api-card.open .api-body{display:block}
.api-card.open .api-head{background:#fafbfc}
.desc{margin:14px 0;color:var(--text);font-size:13.5px}

/* 参数表 */
.block{margin-top:16px}
.block-h{
  font-size:13px;font-weight:600;margin-bottom:8px;
  display:flex;align-items:center;gap:8px;
}
.copy-btn{
  font-size:11px;padding:3px 10px;border:1px solid var(--line);border-radius:6px;
  background:#fff;color:var(--text2);cursor:pointer;font-family:inherit;
  margin-left:auto;
}
.copy-btn:hover{border-color:var(--green);color:var(--green)}
.copy-btn.try-btn{background:var(--green);color:#fff;border-color:var(--green)}
.copy-btn.try-btn:hover{background:#06ad56}
.param-table{width:100%;border-collapse:collapse;font-size:13px}
.param-table th{
  text-align:left;padding:8px 12px;background:var(--code-bg);
  font-weight:600;font-size:12px;color:var(--text2);border-bottom:1px solid var(--line);
}
.param-table td{padding:9px 12px;border-bottom:1px solid #f0f2f4;vertical-align:top}
.param-table tr:last-child td{border-bottom:none}
.pname{
  background:#eef4ff;color:#0550ae;padding:1px 6px;border-radius:4px;
  font-family:ui-monospace,Menlo,monospace;font-size:12.5px;
}
.req{
  color:#d1242f;font-size:10px;margin-left:6px;border:1px solid #ffc9c9;
  background:#fff5f5;padding:0 5px;border-radius:4px;
}
.ptype{
  font-family:ui-monospace,Menlo,monospace;font-size:12px;color:#8250df;
}
.pin{font-size:11px;color:var(--text2);margin-top:2px}
.enum{margin-top:4px;font-size:12px;color:var(--text2)}
.enum code{
  background:var(--code-bg);padding:1px 6px;border-radius:4px;
  font-family:ui-monospace,Menlo,monospace;font-size:11.5px;margin-right:4px;
}

/* 代码块 */
.code{
  background:var(--code-bg);border:1px solid var(--line);border-radius:8px;
  padding:14px 16px;overflow-x:auto;font-size:12.5px;line-height:1.65;
  font-family:ui-monospace,Menlo,Consolas,monospace;margin:0;
  white-space:pre;color:#24292f;
}

/* 错误码 */
.error-table{width:100%;border-collapse:collapse;font-size:13px;
  background:var(--card);border:1px solid var(--line);border-radius:var(--radius);overflow:hidden}
.error-table th{
  text-align:left;padding:11px 16px;background:var(--code-bg);
  font-size:12px;font-weight:600;color:var(--text2);border-bottom:1px solid var(--line);
}
.error-table td{padding:10px 16px;border-bottom:1px solid #f0f2f4}
.error-table tr:last-child td{border-bottom:none}
.error-table code{font-family:ui-monospace,Menlo,monospace;font-size:12.5px}
.ename{color:#0550ae}

/* Toast */
.toast{
  position:fixed;left:50%;bottom:40px;transform:translate(-50%,20px);
  background:rgba(31,35,40,.92);color:#fff;padding:10px 20px;border-radius:8px;
  font-size:13px;opacity:0;pointer-events:none;transition:.22s;z-index:99;
}
.toast.show{opacity:1;transform:translate(-50%,0)}

.empty-search{
  display:none;text-align:center;padding:60px 20px;color:var(--text2);
  background:#fff;border-radius:var(--radius);border:1px solid var(--line);
}
.empty-search.show{display:block}

@media(max-width:900px){
  .side{display:none}
  .layout{padding:16px}
  .search{width:140px}
  .token-input{display:none}
  .topbar .sub{display:none}
}
</style>
</head>
<body>

<div class="topbar">
  <div class="logo">趣聚</div>
  <div>
    <h1>API 文档</h1>
  </div>
  <span class="sub">共 ${total} 个接口 · v1.0.0</span>
  <div class="top-right">
    <input class="token-input" id="tokenInput" placeholder="粘贴 token 后可试发" />
    <input class="search" id="search" placeholder="搜索接口 / 路径…" />
  </div>
</div>

<div class="layout">
  <aside class="side">
    <div class="side-inner">
      <a class="nav-item" href="#overview"><span>概览</span></a>
      ${navItems}
      <a class="nav-item" href="#errors"><span>错误码</span><span class="nav-count">${ERROR_CODES.length}</span></a>
    </div>
  </aside>

  <main class="main">
    <div class="overview" id="overview">
      <h2>概览</h2>
      <div class="meta-grid">
        <div class="meta-item">
          <div class="k">Base URL</div>
          <div class="v green">${esc(baseUrl)}</div>
        </div>
        <div class="meta-item">
          <div class="k">接口总数</div>
          <div class="v">${total}</div>
        </div>
        <div class="meta-item">
          <div class="k">鉴权方式</div>
          <div class="v">Bearer JWT</div>
        </div>
        <div class="meta-item">
          <div class="k">数据格式</div>
          <div class="v">application/json</div>
        </div>
      </div>
      <div class="block">
        <div class="block-h">统一响应格式</div>
        <pre class="code">{
  "code": 0,          // 0 表示成功，非 0 为业务错误
  "message": "ok",    // 提示文案，可直接展示给用户
  "data": { }         // 业务数据，错误时为 null
}</pre>
      </div>
      <div class="block">
        <div class="block-h">鉴权说明</div>
        <p class="desc" style="margin:0">
          标 <span class="badge auth" style="margin:0">需登录</span> 的接口需要在请求头带
          <code style="background:#eef4ff;color:#0550ae;padding:1px 6px;border-radius:4px">Authorization: Bearer &lt;token&gt;</code>，
          token 由 <code>/api/auth/login</code> 获取。<br/>
          本地 mock 登录：code 填 <code>seed_me</code>（林小野）或 <code>seed_101</code>（发起人）。
        </p>
      </div>
    </div>

    <div class="empty-search" id="emptySearch">没有匹配的接口</div>

    ${sections}

    <section class="group" id="errors">
      <h2 class="group-h">错误码<span class="group-count">${ERROR_CODES.length}</span></h2>
      <table class="error-table">
        <thead><tr><th style="width:90px">code</th><th style="width:220px">名称</th><th>说明</th></tr></thead>
        <tbody>${errRows}</tbody>
      </table>
    </section>
  </main>
</div>

<div class="toast" id="toast"></div>

<script>
(function () {
  var toastEl = document.getElementById('toast');
  var toastTimer;
  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('show'); }, 1800);
  }

  // 折叠：默认展开第一组
  var cards = document.querySelectorAll('.api-card');
  cards.forEach(function (card, i) {
    var head = card.querySelector('.api-head');
    head.addEventListener('click', function (e) {
      if (e.target.closest('.copy-btn')) return;
      card.classList.toggle('open');
    });
    if (i < 2) card.classList.add('open');
  });

  // 复制
  document.querySelectorAll('.copy-btn[data-copy]').forEach(function (btn) {
    btn.addEventListener('click', function (e) {
      e.stopPropagation();
      var pre = document.getElementById(btn.getAttribute('data-copy'));
      if (!pre) return;
      var text = pre.textContent;
      if (navigator.clipboard) {
        navigator.clipboard.writeText(text).then(function () { toast('已复制'); });
      } else {
        var ta = document.createElement('textarea');
        ta.value = text;
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
        toast('已复制');
      }
    });
  });

  // 试发请求
  document.querySelectorAll('.try-btn[data-try]').forEach(function (btn) {
    btn.addEventListener('click', function (e) {
      e.stopPropagation();
      var card = btn.closest('.api-card');
      var method = card.querySelector('.method').textContent.trim();
      var path = card.querySelector('.path').textContent.trim();
      var bodyPre = document.getElementById(btn.getAttribute('data-try'));
      var token = (document.getElementById('tokenInput').value || '').trim();

      // 路径参数用示例值替换
      path = path.replace(/:id/g, 'e_demo_1');

      var opts = { method: method, headers: { 'Content-Type': 'application/json' } };
      if (token) opts.headers['Authorization'] = 'Bearer ' + token;
      if (bodyPre && method !== 'GET' && method !== 'DELETE') opts.body = bodyPre.textContent;

      // 用绝对路径，避免相对 /docs 解析错
      var fullUrl = window.location.origin + path;

      btn.textContent = '发送中…';
      fetch(fullUrl, opts)
        .then(function (r) { return r.text(); })
        .then(function (t) {
          var pretty;
          try { pretty = JSON.stringify(JSON.parse(t), null, 2); } catch (err) { pretty = t; }
          showResult(card, method + ' ' + path, pretty);
        })
        .catch(function (err) {
          showResult(card, method + ' ' + path, '请求失败：' + err.message);
        })
        .finally(function () { btn.textContent = '发送'; });
    });
  });

  function showResult(card, title, text) {
    var old = card.querySelector('.result-block');
    if (old) old.remove();
    var div = document.createElement('div');
    div.className = 'block result-block';
    div.innerHTML = '<div class="block-h" style="color:#07c160">实际响应 · ' +
      title.replace(/[<>&]/g, '') + '</div><pre class="code"></pre>';
    div.querySelector('pre').textContent = text;
    card.querySelector('.api-body').appendChild(div);
    toast('请求完成');
  }

  // 搜索
  var search = document.getElementById('search');
  var emptyEl = document.getElementById('emptySearch');
  search.addEventListener('input', function () {
    var kw = search.value.trim().toLowerCase();
    var visible = 0;
    cards.forEach(function (card) {
      var hit = !kw || card.getAttribute('data-search').indexOf(kw) >= 0;
      card.classList.toggle('hide', !hit);
      if (hit) { visible++; if (kw) card.classList.add('open'); }
    });
    // 分组整体隐藏
    document.querySelectorAll('.group').forEach(function (g) {
      if (g.id === 'errors') return;
      var any = g.querySelectorAll('.api-card:not(.hide)').length > 0;
      g.style.display = any ? '' : 'none';
    });
    emptyEl.classList.toggle('show', visible === 0);
  });

  // 快捷键 /
  document.addEventListener('keydown', function (e) {
    if (e.key === '/' && document.activeElement.tagName !== 'INPUT') {
      e.preventDefault();
      search.focus();
    }
  });
})();
</script>
</body>
</html>`;
}

/** GET /docs —— 接口文档页 */
docsRouter.get('/', (req: Request, res: Response) => {
  const baseUrl = `${req.protocol}://${req.get('host')}/api`;
  res.type('html').send(renderPage(baseUrl));
});

/** GET /docs/json —— 机器可读的接口清单，可用于生成 SDK */
docsRouter.get('/json', (_req: Request, res: Response) => {
  res
    .type('application/json; charset=utf-8')
    .send(JSON.stringify({ code: 0, message: 'ok', data: { apis: APIS, errors: ERROR_CODES } }, null, 2));
});
