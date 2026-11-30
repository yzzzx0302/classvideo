@echo off
REM 用 NVIDIA 独显跑本地识别。
REM 依赖：pip install nvidia-cublas-cu12 nvidia-cudnn-cu12（cuDNN 9 / CUDA 12）
setlocal
set "HERE=%~dp0"
set "PATH=%HERE%.venv\Lib\site-packages\nvidia\cublas\bin;%HERE%.venv\Lib\site-packages\nvidia\cudnn\bin;%PATH%"
set "HF_HUB_DISABLE_SYMLINKS_WARNING=1"
set "WHISPER_DEVICE=cuda"
set "WHISPER_COMPUTE_TYPE=float16"
"%HERE%.venv\Scripts\python.exe" "%HERE%app.py"
