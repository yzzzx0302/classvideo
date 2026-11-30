# Design

## 概述

把「录音 → 标记 → 选片段 → 识别 → 文本上屏 → 提问」补成闭环。数据流：

```
MediaRecorder 分片(webm/opus)
   │ multipart 上传（沿用既有上传队列的重试/补传）
   ▼
server/data/audio/<courseId>/<seq>.webm      ← 音频持久化
   │ 片段窗口(startSec, endSec) 由前端提交
   ▼
POST /api/clips/transcribe → TranscriptionService（可替换适配层）
   │ 识别文本
   ▼
前端展示（可编辑）→ 单片段提问 或 多片段分组提问
   ▼
LLM 适配层（本期）→ 后期切 agent 服务（既有 add-classroom-doubt-agent 规格）
```

## 现状缺口（代码证据）

- `apps/mobile/src/views/Record.vue`：`onChunk: (_blob, seq, startSec, endSec)` 丢弃音频，只上传元数据。
- `apps/mobile/src/api/client.ts`：`uploadChunk` 仅提交 `seq/startSec/endSec`。
- `server/src/data/seed.ts`：课程转写为种子文本；`answer.mock.ts` 据此生成"出处"。
- `server/src/modules/marks.controller.ts`：只有 `GET`/`POST`，无删除；`packages/shared/src/api.ts` 无对应路径。

## 技术决策

1. 音频上传形态：分片以 `multipart/form-data` 上传，服务端按 `<courseId>/<seq>` 落盘；原 `POST /api/courses/:id/chunks` 保持兼容（带文件时落盘，不带文件时行为不变），避免破坏已发布的移动端。
2. 存储策略：本期落本地磁盘（`server/data/audio/`），接口按对象存储形态设计，后续替换存储实现不改前端与路由。
3. 片段窗口：前端只提交 `startSec/endSec`，不裁剪音频；默认 `[markSec - 15, markSec + 15]`，两端可拖动；最小长度 5 秒，最长不超过该课程已录制时长；越界时按可用范围收窄并给出提示。
4. 识别适配层：新增 `TranscriptionService`，按环境变量选择实现——配置 `ASR_BASE_URL`/`ASR_API_KEY` 时调用 OpenAI 兼容的语音转写接口；未配置时返回**显式标注为占位**的结果（`status: placeholder`），界面必须显示"未识别"而非假装成转写文本。语音识别与文本大模型是两个不同的能力：按 DeepSeek 公开的 OpenAI 兼容接口形态，其提供文本对话/推理模型，不含语音转写接口，因此识别不挂在 DeepSeek 上。
5. 问答适配层：`LlmService` 走 OpenAI 兼容的 chat 接口，默认 provider 为 DeepSeek（`DEEPSEEK_BASE_URL`/`DEEPSEEK_MODEL`）；分组提问时把各片段识别文本按时间升序拼接，并保留片段与时间点，用于回答的来源回指。后期切换 agent 服务时只替换该适配层。
6. 标记删除：`DELETE /api/marks/:id` 级联删除该标记下的片段窗口、识别文本、疑问与回答；音频分片按保留策略处理（保留期内的文件随课程保留，便于其它标记复用）。
7. 密钥与配置：`.env`（不入库，已在 `.gitignore`）承载 `DEEPSEEK_API_KEY`、`DEEPSEEK_BASE_URL`、`DEEPSEEK_MODEL`、`ASR_BASE_URL`、`ASR_API_KEY`、`ASR_MODEL`；仓库内只保留 `.env.example` 的键名与说明，禁止把真实密钥写入任何入库文件或日志。

## 接口草案

- `POST /api/courses/:id/chunks`（扩展）：multipart，字段 `seq`、`startSec`、`endSec`、`file`。
- `POST /api/clips/transcribe`：提交 `{ courseId, startSec, endSec, markId? }`，返回 `{ clipId, status, text, provider, latencyMs }`。
- `GET /api/clips/:id`：查询片段与其识别结果（用于刷新与失败重试）。
- `POST /api/clip-groups` / `POST /api/clip-groups/:id/clips`：创建分组与追加片段。
- `POST /api/clip-groups/:id/questions`：基于分组提问，返回沿用三层结构且来源标注到片段与时间点。
- `DELETE /api/marks/:id`：删除本人标记并级联清理。

## 隐私与保留

- 音频为课堂内容：仅学生本人可检索自己的片段与识别文本；课堂音频保留 30 天后清理（沿用既有约定）。
- 删除标记即删除其片段窗口与识别文本，不保留副本。
- 识别若走外部服务，必须由环境变量显式开启，默认不向外部发送音频。

## 测试策略

- 单元：片段窗口边界计算（默认值、最小长度、越界收窄）、识别适配层的占位/失败分支、分组上下文按时间排序与来源映射、标记级联删除。
- 接口：分片带文件与不带文件两种形态、识别状态机、分组问答、删除幂等。
- 回归：既有 `npm test -w apps/mobile` 的 17 项用例保持通过；上传队列的弱网行为不回退。
- 真机：录制后确认分片音频出现在服务端目录；拖动窗口后识别文本上屏；多片段分组提问得到带来源的回答；删除标记后列表与时间轴同步。

## 未决项（实现前需要确认）

1. **DeepSeek 凭据不可用**：本次以提供的值调用 `/models` 与 `/chat/completions` 均返回 401，与无效密钥对照一致；需要可用的 API Key（通常形如 `sk-…`）才能接入真实模型。
2. **识别服务选型**：本地自建（如 faster-whisper，音频不出机器）还是云端 ASR（需密钥，音频出机器）。在选定前，识别走占位实现，界面标注"未识别"。
3. **分组语义**：分组是否需要命名与复用、是否有数量上限；片段窗口的最大长度是否需要支持超过 60 秒。

## 结论更新（已落地）

- **模型接入**：改用 DeepSeek 官方 `https://api.deepseek.com/v1`、`deepseek-flash`（模型列表含 `deepseek-flash`、`deepseek-v4-pro`）。之前金山云星流的凭据返回 `consumer is disabled`，属平台侧停用，与本项目代码无关。密钥只写在 `server/.env`（gitignored）。
- **识别服务**：选择**本地自建**，实现见 `tools/local-asr`（faster-whisper + FastAPI，暴露 OpenAI 兼容的 `POST /v1/audio/transcriptions`，音频不出机器）。后端通过 `ASR_BASE_URL=http://127.0.0.1:8010/v1`、`ASR_MODEL=base` 接入；未配置时仍为「未识别」占位。
  - 实测：用 Windows TTS 生成中文课堂音频 → 作为分片上传 → 识别返回 `status=done` 与文本 → 该文本可作为分组提问依据（来源标注 `课堂片段 01:30-02:00`）。
  - 已知坑：`faster-whisper 1.2` 与 `av 19` 不兼容（`open() got an unexpected keyword argument 'metadata_errors'`），`requirements.txt` 已钉 `av>=16,<19`；国内下载模型需 `HF_ENDPOINT=https://hf-mirror.com`。
  - 精度：`base` 模型对同音字有误（如「函数→寒属」「对称轴→对趁走」），需要更准可改 `WHISPER_MODEL=small`（约 480MB）。识别结果可在界面上人工校正（人工补录文本同样计入依据）。
  - 模型对比（同一段 15 秒 TTS 课堂音频）：`base` 有 4 处同音字错误；`small` 仅 1 处（副/负），CPU int8 约 7 秒。
  - **独显加速**：本机为 RTX 5060 Laptop（8GB），装 `nvidia-cublas-cu12` + `nvidia-cudnn-cu12` 后用 `tools/local-asr/run-gpu.cmd`（`WHISPER_DEVICE=cuda` + `float16`）启动：首次 3.9 秒（含加载到显存），之后 **0.5 秒**，显存占用约 727MB。模型也支持按请求切换（`ASR_MODEL`），识别服务按名缓存已加载的模型。
