@echo off
setlocal
cd /d "%~dp0"
chcp 65001 >nul
title OAS - Tiếng Việt
echo Mở trình duyệt tại http://127.0.0.1:22267/ khi máy chủ sẵn sàng.
echo Nhấn Ctrl+C để dừng máy chủ.
if exist ".venv\Scripts\python.exe" (
    ".venv\Scripts\python.exe" server.py --host 127.0.0.1 --port 22267
) else if exist "toolkit\python.exe" (
    "toolkit\python.exe" server.py --host 127.0.0.1 --port 22267
) else (
    python server.py --host 127.0.0.1 --port 22267
)
if errorlevel 1 (
    echo Không thể khởi động OAS. Xem hướng dẫn trong README.vi.md.
    pause
    exit /b 1
)
