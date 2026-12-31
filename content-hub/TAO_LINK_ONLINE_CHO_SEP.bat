@echo off
chcp 65001 >nul
title Tao link online cho sep xem Content - Hien
echo ===============================================================
echo   DANG TAO LINK ONLINE (HTTPS) CHO CONTENT - HIEN...
echo   (Hay giu cua so nay mo khi sep dang xem; tim dong https://...trycloudflare.com)
echo ===============================================================
echo.
"E:\Antigravity\Content-Hub\bin\cloudflared.exe" tunnel --url http://localhost:3456
pause
