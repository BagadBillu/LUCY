@echo off
title Alpha Moneyplant website
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 (
  echo.
  echo  Node.js is not installed yet.
  echo  Your browser will open nodejs.org - install the "LTS" version, then double-click this file again.
  start "" https://nodejs.org
  pause
  exit /b
)

if not exist node_modules (
  echo.
  echo  First run: installing the website's packages. This takes a minute or two...
  call npm install
  if errorlevel 1 (
    echo  Installation failed. Check your internet connection and try again.
    pause
    exit /b
  )
)

if not exist server\.env copy server\.env.example server\.env >nul

echo.
echo  Starting the website...
echo  On this laptop it opens automatically at http://localhost:5173
echo  To open it on your phone (same Wi-Fi), use the "Network" address shown below.
echo  Keep this window open while you use the site. Close it to stop.
echo.
start "" cmd /c "timeout /t 6 >nul & start http://localhost:5173"
call npm run dev
pause
