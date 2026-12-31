@echo off
chcp 65001 >nul
net session >nul 2>&1
if %errorlevel% neq 0 (
  powershell -NoProfile -Command "Start-Process -FilePath '%~f0' -Verb RunAs"
  exit /b
)
title Mo cong 3456 cho may sep truy cap Content - Hien
echo ===============================================================
echo   DANG MO CONG 3456 TREN WINDOWS FIREWALL CHO CONTENT - HIEN
echo ===============================================================
netsh advfirewall firewall delete rule name="Content-Hien WebApp 3456" >nul 2>&1
netsh advfirewall firewall add rule name="Content-Hien WebApp 3456" dir=in action=allow protocol=TCP localport=3456 profile=any
if %errorlevel%==0 (
  echo.
  echo [THANH CONG] Da mo cong 3456!
  echo Gui 1 trong 2 link sau cho sep mo tren trinh duyet:
  echo   - Neu sep dung Wi-Fi ALPHA GROUP : http://172.16.30.212:3456
  echo   - Neu sep cam day mang LAN       : http://192.168.14.79:3456
) else (
  echo.
  echo [LOI] Khong mo duoc cong 3456.
)
echo.
pause
