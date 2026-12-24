# 出题酱本地预览启动器（开发自测入口，不是独立 exe）
$ErrorActionPreference = 'Continue'
$root = Split-Path -Parent $MyInvocation.MyCommand.Definition
$appDir = Join-Path $root 'com.doubao\app'
$cli = Join-Path $env:LOCALAPPDATA 'Doubao\User Data\Default\connector_runtime\tool_prefix\dbx.cmd'
$log = Join-Path $root 'dev-launcher.log'
$errLog = Join-Path $root 'dev-launcher.err'
$defaultUrl = 'http://127.0.0.1:9000/?embed=agent'

function Test-PreviewUp {
  try { $r = Invoke-WebRequest -Uri 'http://127.0.0.1:9000/' -UseBasicParsing -TimeoutSec 3; return $true }
  catch { return $false }
}

# 首次启动安装前端依赖
if (-not (Test-Path (Join-Path $appDir 'node_modules'))) {
  Write-Host '首次启动，正在安装前端依赖（约 1 分钟）...' -ForegroundColor Cyan
  Push-Location $appDir
  npm install --no-audit --no-fund
  Pop-Location
}

# 服务已在运行则直接打开
if (Test-PreviewUp) {
  Write-Host '预览已在运行，正在打开...' -ForegroundColor Green
  Start-Process $defaultUrl
  return
}

Write-Host '正在启动出题酱预览服务（首次编译约 1-2 分钟），请勿关闭本窗口...' -ForegroundColor Cyan
if (Test-Path $log) { Remove-Item $log -Force }
if (Test-Path $errLog) { Remove-Item $errLog -Force }

$p = Start-Process -FilePath $cli -ArgumentList @('dev','--app','--agent','--dev-id','local-launch','--cwd',$root) `
  -RedirectStandardOutput $log -RedirectStandardError $errLog -WindowStyle Normal -PassThru

$ready = $false
$url = $defaultUrl
for ($i = 0; $i -lt 60; $i++) {
  Start-Sleep -Seconds 3
  if (Test-Path $log) {
    $content = Get-Content $log -Raw -ErrorAction SilentlyContinue
    if ($content -match "webDebuggerUrl='([^']+)'") { $url = $Matches[1]; $ready = $true; break }
    if (Test-PreviewUp) { $ready = $true; break }
  }
  if ($p.HasExited) {
    Write-Host '服务进程已退出，请查看日志：' $log -ForegroundColor Red
    exit 1
  }
}

if ($ready) {
  Start-Process $url
  Write-Host '已在浏览器打开出题酱预览。关闭本窗口将停止预览服务。' -ForegroundColor Green
  $p.WaitForExit()
} else {
  Write-Host '超时未就绪，请查看日志：' $log -ForegroundColor Red
}
