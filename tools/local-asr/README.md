# 本地语音识别服务（local-asr）

给「课间智录」学生端提供**不出机器**的语音转写能力，接口与 OpenAI 的
`POST /v1/audio/transcriptions` 兼容，因此后端只需改环境变量即可切换。

## 安装与启动

```bash
cd tools/local-asr
python -m venv .venv
.venv\Scripts\pip install -r requirements.txt
.venv\Scripts\python app.py            # 监听 127.0.0.1:8010
```

首次启动会自动下载模型（`base` 约 140MB，`small` 约 480MB）。

> 国内网络访问 HuggingFace 可能超时，下载模型时可用镜像：
> `set HF_ENDPOINT=https://hf-mirror.com` 后再启动。
>
> `av` 需使用 16.x：`faster-whisper 1.2` 与 `av 19` 不兼容（会报
> `open() got an unexpected keyword argument 'metadata_errors'`）。

## 接到后端

在 `server/.env` 中配置（该文件不入库）：

```
ASR_BASE_URL=http://127.0.0.1:8010/v1
ASR_MODEL=base
```

重启后端后，「识别这段」就会走本地识别；不配置时仍显示「未识别」占位。

## 接口

- `GET /healthz` → `{"status":"ok","model":"base"}`
- `POST /v1/audio/transcriptions`（multipart：`file`、`model`、`language`）→ `{"text":"…","language":"zh","duration":12.3}`

## 说明

- 默认 `WHISPER_COMPUTE_TYPE=int8` 跑在 CPU 上，几十秒的课堂片段通常在数秒内返回。
- 有独显时可用 `WHISPER_DEVICE=cuda`（需安装对应的 CUDA 依赖）。
- 模型与依赖体积较大，`.venv/` 已在 `.gitignore` 中忽略。

## 用 NVIDIA 独显加速

```bash
cd tools/local-asr
.venv\Scripts\pip install nvidia-cublas-cu12 nvidia-cudnn-cu12   # CUDA 12 + cuDNN 9
run-gpu.cmd                                                     # 等价于下面这组环境变量
```

`run-gpu.cmd` 做的事：把 venv 里 `nvidia\cublas\bin`、`nvidia\cudnn\bin` 加进 `PATH`，
再设 `WHISPER_DEVICE=cuda`、`WHISPER_COMPUTE_TYPE=float16` 后启动。

实测（RTX 5060 Laptop，`small` 模型，15 秒音频）：CPU int8 约 7 秒 → 独显 float16 约 1 秒以内。
