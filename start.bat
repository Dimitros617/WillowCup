@echo off
chcp 65001 >nul
title ChristmasCup
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Chybi Node.js. Nainstaluj ho z https://nodejs.org a spust znovu.
  pause
  exit /b 1
)
node server.mjs --open
pause
