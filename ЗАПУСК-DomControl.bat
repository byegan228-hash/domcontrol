@echo off
chcp 65001 >nul
title DomControl
cd /d "%~dp0"

echo Запускаю общий API DomControl...
start "DomControl API" cmd /k "cd /d %~dp0server && npm start"

echo Запускаю сайт DomControl...
start "DomControl Web" cmd /k "cd /d %~dp0 && pnpm dev"

echo.
echo Сайт откроется через несколько секунд:
echo   http://localhost:8443
echo.
echo Не закрывайте чёрные окна API и Web, пока пользуетесь приложением.
timeout /t 5 >nul
start "" "http://localhost:8443"
