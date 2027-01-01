@echo off
chcp 65001 >nul
cd /d "%~dp0"
where node >nul 2>nul || (echo Сначала установи Node.js LTS с сайта nodejs.org & pause & exit /b)
call npm ci || (pause & exit /b)
call npm run deploy
pause
