/**
 * 创建「趣聚后端」桌面快捷方式
 * 通过 WScript.Shell COM（经由 PowerShell）创建，格式由系统保证正确。
 * 用法：node scripts/make-shortcuts.js
 */
const { execFileSync } = require('child_process');
const path = require('path');
const fs = require('fs');
const os = require('os');

const PROJECT_DIR = path.resolve(__dirname, '..', 'server');
const START_BAT = path.join(PROJECT_DIR, 'start.bat');
const STOP_BAT = path.join(PROJECT_DIR, 'stop.bat');

function findDesktop() {
  const home = os.homedir();
  const cands = [path.join(home, 'Desktop')];
  const oneDrive = process.env.OneDrive;
  if (oneDrive) cands.push(path.join(oneDrive, 'Desktop'));
  for (const c of cands) {
    if (fs.existsSync(c) && fs.statSync(c).isDirectory()) return c;
  }
  return path.join(home, 'Desktop');
}

function findNode() {
  const dirs = (process.env.PATH || '').split(path.delimiter);
  for (const d of dirs) {
    const p = path.join(d.replace(/"/g, ''), 'node.exe');
    if (fs.existsSync(p)) return p;
  }
  return '';
}

function psQuote(s) {
  // PowerShell 单引号字符串：内部的单引号要写成两个
  return `'${String(s).replace(/'/g, "''")}'`;
}

function createShortcut(lnkPath, targetPath, workDir, description, iconPath, minimized) {
  const iconLine = iconPath
    ? `$s.IconLocation = ${psQuote(iconPath)};`
    : '';
  const windowStyle = minimized ? 7 : 1;

  const script = [
    '$ErrorActionPreference = "Stop";',
    '$s = (New-Object -ComObject WScript.Shell).CreateShortcut(' + psQuote(lnkPath) + ');',
    '$s.TargetPath = ' + psQuote(targetPath) + ';',
    '$s.WorkingDirectory = ' + psQuote(workDir) + ';',
    '$s.Description = ' + psQuote(description) + ';',
    '$s.WindowStyle = ' + windowStyle + ';',
    iconLine,
    '$s.Save();',
    'Write-Output "ok"',
  ].join(' ');

  execFileSync('powershell.exe', [
    '-NoProfile',
    '-NonInteractive',
    '-ExecutionPolicy', 'Bypass',
    '-Command', script,
  ], { stdio: 'pipe', windowsHide: true });
}

function main() {
  if (!fs.existsSync(START_BAT)) {
    console.error(`[错误] 找不到 ${START_BAT}`);
    process.exit(1);
  }

  const desktop = findDesktop();
  const nodeExe = findNode();
  const icon = nodeExe ? `${nodeExe},0` : '';

  const startLnk = path.join(desktop, '趣聚后端 - 启动.lnk');
  createShortcut(
    startLnk,
    START_BAT,
    PROJECT_DIR,
    '启动趣聚后端本地服务（关闭窗口即停止）',
    icon,
    false
  );
  console.log(`已创建：${startLnk}`);

  if (fs.existsSync(STOP_BAT)) {
    const stopLnk = path.join(desktop, '趣聚后端 - 停止.lnk');
    createShortcut(
      stopLnk,
      STOP_BAT,
      PROJECT_DIR,
      '强制停止趣聚后端服务并释放 3000 端口',
      icon,
      true
    );
    console.log(`已创建：${stopLnk}`);
  }

  // 验证：读回快捷方式属性
  const verifyScript = `
    $sh = New-Object -ComObject WScript.Shell;
    @('${startLnk.replace(/'/g, "''")}') | ForEach-Object {
      if (Test-Path $_) {
        $s = $sh.CreateShortcut($_);
        Write-Output ("目标: " + $s.TargetPath);
        Write-Output ("工作目录: " + $s.WorkingDirectory);
      }
    }
  `;
  const out = execFileSync('powershell.exe', [
    '-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-Command', verifyScript,
  ], { encoding: 'utf8', windowsHide: true });

  console.log('\n验证结果：');
  console.log(out.trim());
}

main();
