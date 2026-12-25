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

rem Sazky z mobilu: port 4180 se otevre jen zarizenim ve stejne siti a jen po dobu,
rem co je toto okno otevrene. Pak se firewall sam vrati do puvodniho stavu.
set "LAN=--lan"
for /f "delims=" %%N in ('node -p process.execPath') do set "NODEEXE=%%N"
echo Povoluji mobily v domaci siti. Windows se zeptaji na potvrzeni, klikni ANO.
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0firewall.ps1" -Start -Node "%NODEEXE%"
if not errorlevel 1 goto start
echo Port neni povoleny, appka pojede bez sazek z mobilu.
set "LAN="

:start
node server.mjs --open %LAN%
pause
