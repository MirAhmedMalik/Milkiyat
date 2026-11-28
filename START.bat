@echo off
title Milkiyat
cd /d "%~dp0"
where node >nul 2>nul || (echo Please install Node.js from https://nodejs.org first. & pause & exit /b 1)
node scripts\start.mjs
pause
