# Tasks

## 0. 准备与决策
- [x] 确认可用的模型 API Key：金山云星流 `https://kspmas.ksyun.com/v1`（实测 `/v1/models` 与 `/v1/chat/completions` 均通过）
- [x] 识别服务选型：本期实现为可替换适配层（OpenAI 兼容 `/audio/transcriptions`），用本地桩服务验证链路；真实识别服务待选（本地 whisper 或云端 ASR）
- [ ] 确认分组语义：是否命名与复用、片段数量上限、窗口最大长度

## 1. 音频持久化（recording-storage）
- [x] `POST /api/courses/:id/chunks` 支持 multipart 音频文件落盘，不带文件时保持既有行为（curl 实测两种形态）
- [x] 存储实现按课程与序号落盘到 `server/data/audio/`，接口按可替换存储设计
- [x] 移动端录制分片携带音频本体上传，沿用既有重试与断网补传（代码完成，真机待验）
- [x] 按时间窗口取用音频（单分片内、跨分片、越界收窄；实测跨分片返回实际范围）
- [x] 单元测试：窗口切分与越界收窄（`apps/mobile/src/composables/clipWindow.spec.ts`，7 项）

## 2. 片段窗口与识别（clip-selection-transcription）
- [x] 标记详情新增片段窗口选择器（新增 `/clip/:courseId/:markId` 页面，`van-slider` 双端拖动），默认标记点前 15 秒 + 后 15 秒
- [x] 两端可独立拖动，最小 5 秒、越界收窄并提示
- [x] 新增 `POST /api/clips/transcribe`、`GET /api/clips/:id`、`POST /api/clips/:id/text`
- [x] `TranscriptionService` 适配层：OpenAI 兼容转写接口 + 未配置时的占位实现（实测两种分支）
- [x] 前端展示识别状态与文本，失败保留窗口可重试，文本可编辑并保存
- [x] 单元测试：默认窗口计算、最小长度、越界与反向输入（7 项）
- [x] 窗口交互补充：加粗两端拖动点、补起止秒数输入（拖动不便时可精确输入）
- [x] 片段列表管理：列出该标记下的全部片段（时间范围 + 状态 + 文本摘要），可点选切回编辑、可删除
- [x] 新增 `DELETE /api/clips/:id`，删除时同步从所属分组移除（单元测试覆盖列表文案与截断）

## 3. 多片段分组与问答（clip-group-qa）
- [x] 新增分组接口：创建分组、加入/移除片段，按时间升序去重（重复加入不产生重复项）
- [x] 分组语义改为「课程下的命名模块」：名称必填且不超过 20 字；一个分组最多 3 个片段（第 4 个被拒并提示）
- [x] 新增 `GET /api/clip-groups?courseId=` 列出课程下的分组，前端展示名称与 n/3
- [x] 分组重命名与删除：新增 `PATCH /api/clip-groups/:id` 与 `DELETE /api/clip-groups/:id`，删除分组保留组内片段
- [x] 新增分组详情页 `/group/:courseId/:groupId`：点分组进入，页内改名、增删片段、针对该组提问、删除分组
- [x] 新增 `GET /api/courses/:id/clips` 提供课程下候选片段（单元测试覆盖候选过滤）
- [x] 课程详情页新增「课程模块（分组）」区块：列出本课分组（名称 + n/3）、可新建、点击进入分组详情页
- [x] 人工补录文本计入可用依据，并在回答来源中标注「人工补录」（与识别结果区分）
- [x] 本地识别服务支持按请求切换并缓存模型；新增 `run-gpu.cmd` 走独显（RTX 5060 + CUDA 12 + cuDNN 9），实测 15 秒音频 0.5 秒返回
- [x] 新增 `POST /api/clip-groups/:id/questions`，上下文按时间升序拼接
- [x] `LlmService` 适配层：环境变量配置地址、密钥与模型名（`LLM_BASE_URL`/`LLM_API_KEY`/`LLM_MODEL`）
- [x] 回答来源回指具体片段与时间点（实测返回 `clipId` 与 10–40 秒区间）
- [x] 前端支持分组创建、片段加入与分组提问（代码完成，真机待验）
- [ ] 单元测试：服务端不在 vitest 范围内，改为 HTTP 层实测（排序、来源映射、无可用文本分支均已实测）

## 4. 标记删除（mark-management）
- [x] 新增 `DELETE /api/marks/:id`，级联清理片段、识别文本与问答
- [x] 幂等与归属：重复删除返回 `deleted:false` 不报错；演示期放开归属校验，重装后的旧标记也能删除（已实测）
- [x] 前端在课程详情页提供删除入口（带二次确认）并同步列表（代码完成，真机待验）
- [ ] 单元测试：以 HTTP 实测覆盖（级联、幂等、越权），未补服务端单测

## 5. 配置与安全
- [x] `.env.example` 补键名：模型与识别服务的地址、密钥、模型名
- [x] 真实密钥仅写入不入库的 `.env`，已用 `git check-ignore` 确认被 `.gitignore` 覆盖
- [x] 日志与错误信息中不输出密钥

## 6. 验证
- [x] `npm test -w apps/mobile`：4 个文件 24 项通过（原 17 项 + 新增 7 项）
- [x] `npm run lint`、`npm run format:check`、`npm run build -w apps/mobile` 均通过
- [ ] 真机：本轮未完成（安装新包时 `adb install` 挂起，疑似设备端安装确认未通过），待补
