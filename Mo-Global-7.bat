@echo off
setlocal
cd /d "%~dp0"
chcp 65001 >nul
set "PYTHON=python"
if exist ".venv\Scripts\python.exe" set "PYTHON=.venv\Scripts\python.exe"
if exist "toolkit\python.exe" set "PYTHON=toolkit\python.exe"
"%PYTHON%" -X utf8 -u dd-global7.py
if errorlevel 1 (
  echo Thu chay start-vi.bat de dung ban CPU.
  pause
  exit /b 1
)
