@echo off
setlocal
cd /d "%~dp0"
chcp 65001 >nul
if not exist ".train\Scripts\python.exe" (
  py -3.10 -m venv .train
  if errorlevel 1 goto fail
)
set "PY=.train\Scripts\python.exe"
if not exist ".train\ready" (
  "%PY%" -m pip install numpy==1.26.4 onnx==1.17.0
  if errorlevel 1 goto fail
  "%PY%" -m pip install torch==2.5.1+cu124 --index-url https://download.pytorch.org/whl/cu124
  if errorlevel 1 goto fail
  echo OK>.train\ready
)
"%PY%" -c "import torch,sys; sys.exit(0 if torch.cuda.is_available() else 1)"
if errorlevel 1 (
  echo CUDA khong san sang. Kiem tra driver NVIDIA.
  goto fail
)
"%PY%" -u train_field.py
if errorlevel 1 goto fail
echo Da xuat dd_field.onnx trong thu muc huan luyen.
pause
exit /b 0
:fail
echo Huan luyen chua hoan tat. Xem loi phia tren.
pause
exit /b 1
