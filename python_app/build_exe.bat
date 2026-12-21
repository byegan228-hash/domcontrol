@echo off
chcp 65001 >nul
cd /d "%~dp0"
python -m PyInstaller --noconfirm --clean --windowed --name DomControl --icon assets\domcontrol.ico --add-data "assets;assets" --exclude-module PySide6.QtWebEngineCore --exclude-module PySide6.QtWebEngineWidgets --exclude-module PySide6.QtQuick --exclude-module PySide6.QtQml --exclude-module PySide6.Qt3DCore --exclude-module PySide6.QtMultimedia main.py
if errorlevel 1 exit /b 1
echo.
echo Gotovo: python_app\dist\DomControl\DomControl.exe
