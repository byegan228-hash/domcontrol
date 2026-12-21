@echo off
chcp 65001 >nul
cd /d "%~dp0"
where python >nul 2>nul
if errorlevel 1 (
  echo Python не найден. Установите Python 3.10+ с python.org и повторите запуск.
  pause
  exit /b 1
)
python -c "import PySide6" >nul 2>nul
if errorlevel 1 (
  echo Установка PySide6...
  python -m pip install -r python_app\requirements.txt
)
start "" pythonw python_app\main.py
if errorlevel 1 python python_app\main.py
