$ErrorActionPreference = 'Stop'

$skillRoot = Split-Path -Parent $MyInvocation.MyCommand.Path
$runtimeDir = Join-Path $skillRoot 'runtime'
$reportDir = Join-Path $skillRoot 'report\latest'
$envExample = Join-Path $runtimeDir '.env.example'
$envFile = Join-Path $runtimeDir '.env'

Write-Host '[1/4] Check Node.js and npm'
node --version
npm --version

Write-Host '[2/4] Install local runtime dependencies'
Push-Location $runtimeDir
try {
  npm install

  Write-Host '[3/4] Install Playwright Chromium'
  npx playwright install chromium
} finally {
  Pop-Location
}

Write-Host '[4/4] Create local config and output folders'
New-Item -ItemType Directory -Path $reportDir -Force | Out-Null

if (-not (Test-Path -LiteralPath $envFile) -and (Test-Path -LiteralPath $envExample)) {
  Copy-Item -LiteralPath $envExample -Destination $envFile
}

Write-Host ''
Write-Host 'Install complete.'
Write-Host 'Next steps:'
Write-Host '1. Double-click start.bat'
Write-Host '2. Or run powershell -ExecutionPolicy Bypass -File .\run_attention_preview.ps1 -Url https://example.com -Device desktop'
