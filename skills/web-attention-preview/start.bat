@echo off
setlocal
cd /d "%~dp0"

echo Web Attention Preview
echo.
echo 1. Install local engine
echo 2. Run interactive analysis
echo 3. Open latest report
echo 4. Open README
echo.
set /p choice=Choose 1, 2, 3, or 4: 

if "%choice%"=="1" (
  call "%SystemRoot%\System32\WindowsPowerShell\v1.0\powershell.exe" -NoProfile -ExecutionPolicy Bypass -File "%~dp0install_local_engine.ps1"
  pause
  exit /b
)

if "%choice%"=="2" (
  node "%~dp0interactive_run_attention_preview.js"
  pause
  exit /b
)

if "%choice%"=="3" (
  start "" "%~dp0report\latest\report.html"
  exit /b
)

if "%choice%"=="4" (
  start "" "%~dp0README.html"
  exit /b
)

echo Unknown choice.
pause
