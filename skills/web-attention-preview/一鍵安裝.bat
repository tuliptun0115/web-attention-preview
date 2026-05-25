@echo off
setlocal
cd /d "%~dp0"
call "%SystemRoot%\System32\WindowsPowerShell\v1.0\powershell.exe" -NoProfile -ExecutionPolicy Bypass -File "%~dp0install_local_engine.ps1"
echo.
echo Installation finished. Press any key to close.
pause >nul
