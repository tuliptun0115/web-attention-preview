param(
  [Parameter(Mandatory = $true)]
  [string]$Url,

  [ValidateSet('desktop', 'mobile')]
  [string]$Device = 'desktop',

  [string]$Context = '',

  [switch]$WithLlm,

  [string]$GeminiApiKey = '',

  [string]$LocalStorageKey = '',

  [string]$LocalStorageFile = ''
)

$ErrorActionPreference = 'Stop'

$skillRoot = Split-Path -Parent $MyInvocation.MyCommand.Path
$runtimeDir = Join-Path $skillRoot 'runtime'
$scriptPath = Join-Path $runtimeDir 'analyze_attention.js'

$arguments = @($scriptPath, '--url', $Url, '--device', $Device)

if ($Context) {
  $arguments += @('--context', $Context)
}

if ($WithLlm) {
  $arguments += '--with-llm'
}

if ($LocalStorageKey -and $LocalStorageFile) {
  $arguments += @('--local-storage-key', $LocalStorageKey, '--local-storage-file', $LocalStorageFile)
}

Push-Location $runtimeDir
try {
  $previousApiKey = $env:GEMINI_API_KEY
  if (-not [string]::IsNullOrWhiteSpace($GeminiApiKey)) {
    $env:GEMINI_API_KEY = $GeminiApiKey
  }
  & node @arguments
} finally {
  if (-not [string]::IsNullOrWhiteSpace($GeminiApiKey)) {
    if ($null -eq $previousApiKey) {
      Remove-Item Env:\GEMINI_API_KEY -ErrorAction SilentlyContinue
    } else {
      $env:GEMINI_API_KEY = $previousApiKey
    }
  }
  Pop-Location
}
