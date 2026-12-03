@echo off
rem AIMCS QR - pokrece lokalni server i otvara DEMO u Chrome-u (za prezentaciju).
rem Zatvaranje: zatvorite crni prozor "AIMCS QR server".
cd /d "%~dp0"
set URL=http://localhost:8765/demo/demo-aimcs-klanje.html
start "AIMCS QR server" powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0alati\server.ps1"
timeout /t 2 /nobreak >nul
start "" chrome "%URL%" 2>nul || start "" "%URL%"
