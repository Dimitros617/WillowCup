@echo off
rem Vrati firewall do puvodniho stavu, kdyby se pocitac vypnul driv nez appka.
chcp 65001 >nul
net session >nul 2>&1
if errorlevel 1 (
  echo Potrebuji prava spravce, Windows se ted zepta. Klikni ANO.
  powershell -NoProfile -Command "Start-Process -FilePath '%~f0' -Verb RunAs"
  exit /b
)
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0firewall.ps1" -Revert
pause
