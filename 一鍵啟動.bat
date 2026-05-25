@echo off
setlocal
cd /d "%~dp0"

echo Web Attention Preview
echo.
echo This launcher will check the local engine, start the web UI, and open your browser.
echo.

where node >nul 2>nul
if errorlevel 1 (
  echo Node.js is not installed or not available in PATH.
  echo Please install Node.js 18 or newer, then run this file again.
  pause
  exit /b 1
)

where npm >nul 2>nul
if errorlevel 1 (
  echo npm is not installed or not available in PATH.
  echo Please install Node.js 18 or newer, then run this file again.
  pause
  exit /b 1
)

if not exist "%~dp0node_modules" (
  echo Installing project dependencies...
  call npm install
  if errorlevel 1 (
    echo npm install failed.
    pause
    exit /b 1
  )
)

if not exist "%~dp0skills\web-attention-preview\runtime\node_modules" (
  echo Installing skill runtime...
  call npm run skill:install
  if errorlevel 1 (
    echo Skill runtime installation failed.
    pause
    exit /b 1
  )
)

echo.
echo Starting local web UI...
echo URL: http://127.0.0.1:3000
echo.
start "" "http://127.0.0.1:3000"
npm run dev

pause
