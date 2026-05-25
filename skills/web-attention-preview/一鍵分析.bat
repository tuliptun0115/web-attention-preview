@echo off
setlocal
cd /d "%~dp0"

echo Launching interactive attention preview...
node "%~dp0interactive_run_attention_preview.js"

if errorlevel 1 (
  echo.
  echo Analysis did not complete successfully.
  pause
)
