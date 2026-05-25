$ErrorActionPreference = 'Stop'

$toolRoot = Split-Path -Parent $MyInvocation.MyCommand.Path
$skillRoot = Split-Path -Parent $toolRoot
$skillsRoot = Split-Path -Parent $skillRoot
$outputRoot = Join-Path $skillsRoot '_share'
$zipPath = Join-Path $outputRoot 'web-attention-preview-local.zip'
$stagingDir = Join-Path $outputRoot 'web-attention-preview'

if (Test-Path -LiteralPath $stagingDir) {
  Remove-Item -LiteralPath $stagingDir -Recurse -Force
}

if (Test-Path -LiteralPath $zipPath) {
  Remove-Item -LiteralPath $zipPath -Force
}

New-Item -ItemType Directory -Path $outputRoot -Force | Out-Null
New-Item -ItemType Directory -Path $stagingDir -Force | Out-Null

$items = Get-ChildItem -LiteralPath $skillRoot -Force | Where-Object { $_.Name -ne '_share' }
foreach ($item in $items) {
  Copy-Item -LiteralPath $item.FullName -Destination $stagingDir -Recurse -Force
}

$removeTargets = @(
  (Join-Path $stagingDir 'report'),
  (Join-Path $stagingDir 'runtime\node_modules'),
  (Join-Path $stagingDir 'runtime\.env')
)

foreach ($target in $removeTargets) {
  if (Test-Path -LiteralPath $target) {
    Remove-Item -LiteralPath $target -Recurse -Force
  }
}

Compress-Archive -Path (Join-Path $stagingDir '*') -DestinationPath $zipPath -Force

Write-Host "Share package created: $zipPath"
