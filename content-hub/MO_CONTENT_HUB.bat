@echo off
chcp 65001 >nul
title Content - Hiền — Web App
echo =======================================================
echo   DANG KHOI DONG CONTENT - HIEN...
echo =======================================================
cd /d "E:\Antigravity\Content-Hub\webapp"
start "" "http://localhost:3456"
node server.js
pause
