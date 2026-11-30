"""本地语音识别服务：提供 OpenAI 兼容的 POST /v1/audio/transcriptions。

课堂音频不出机器，适合作为演示/私有化部署的识别后端。

启动：
    python -m venv .venv
    .venv\\Scripts\\pip install -r requirements.txt
    .venv\\Scripts\\python app.py

环境变量：
    ASR_HOST             监听地址，默认 127.0.0.1
    ASR_PORT             监听端口，默认 8010
    WHISPER_MODEL        模型，默认 base（tiny/base/small/medium/large-v3）
    WHISPER_DEVICE       cpu / cuda，默认 cpu
    WHISPER_COMPUTE_TYPE int8 / float32，默认 int8
    WHISPER_INITIAL_PROMPT  引导语，默认要求输出简体中文
"""

import os
import tempfile

import uvicorn
from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from faster_whisper import WhisperModel

MODEL_NAME = os.getenv("WHISPER_MODEL", "base")
DEVICE = os.getenv("WHISPER_DEVICE", "cpu")
COMPUTE_TYPE = os.getenv("WHISPER_COMPUTE_TYPE", "int8")
DEFAULT_PROMPT = os.getenv("WHISPER_INITIAL_PROMPT", "以下是普通话的课堂录音，请用简体中文转写。")

app = FastAPI(title="local-asr", version="0.1.0")
_models: dict[str, WhisperModel] = {}


def get_model(name: str | None = None) -> WhisperModel:
    """按名称缓存模型；未指定时用 WHISPER_MODEL（默认 base）。"""
    key = (name or MODEL_NAME).strip() or MODEL_NAME
    if key not in _models:
        _models[key] = WhisperModel(key, device=DEVICE, compute_type=COMPUTE_TYPE)
    return _models[key]


@app.get("/healthz")
def healthz() -> dict[str, str]:
    return {"status": "ok", "model": MODEL_NAME, "loaded": ",".join(_models.keys()) or "-"}


@app.post("/v1/audio/transcriptions")
async def transcriptions(
    file: UploadFile = File(...),
    model: str = Form("base"),
    language: str = Form("zh"),
) -> dict[str, object]:
    data = await file.read()
    if not data:
        raise HTTPException(status_code=400, detail="empty audio")

    suffix = os.path.splitext(file.filename or "audio.webm")[1] or ".webm"
    with tempfile.NamedTemporaryFile(suffix=suffix, delete=False) as tmp:
        tmp.write(data)
        path = tmp.name
    try:
        segments, info = get_model(model).transcribe(
            path,
            language=language or None,
            vad_filter=True,
            initial_prompt=DEFAULT_PROMPT or None,
        )
        text = "".join(segment.text for segment in segments).strip()
    finally:
        os.unlink(path)

    return {"text": text, "language": info.language, "duration": info.duration}


if __name__ == "__main__":
    uvicorn.run(app, host=os.getenv("ASR_HOST", "127.0.0.1"), port=int(os.getenv("ASR_PORT", "8010")))
