@echo off
chcp 65001 >nul
cd /d "%~dp0"
python build_exe.py
if errorlevel 1 exit /b 1
echo.
echo Gotovo: python_app\dist\DomControl\DomControl.exe
