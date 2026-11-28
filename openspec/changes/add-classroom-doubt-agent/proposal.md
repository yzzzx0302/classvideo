# Proposal

## Why

“课间智录（移动端）MVP”需要支撑课堂一键标记疑问后的 agent 答疑能力：学生标记没听懂的时间点后，系统要自动生成针对性解释并允许追问。当前代码库为空，需要从零交付一个可打包提交至星源 AgentKit 平台的答疑 agent 服务。需求背景与全部关键决策已经在头脑风暴产物 `docs/superpowers/specs/2026-11-27-classroom-doubt-agent-design.md` 中确认。

## What Changes

- 新增基于 Python + FastAPI 的无状态 HTTP 服务，作为星源 AgentKit 代码包交付
- 新增标记答疑接口 `POST /api/v1/doubt/answer`：根据标记时间点、转写文本窗口与可选课纲生成解释与建议追问
- 新增追问对话接口 `POST /api/v1/chat`：客户端携带历史消息进行多轮追问
- 新增健康检查接口 `GET /healthz`，供平台探活，不依赖 LLM
- 新增 OpenAI 兼容 LLM 客户端封装，模型、端点、密钥全部通过环境变量配置，密钥不进代码包
- 新增助教角色 Prompt 模板、请求校验与 LLM 故障统一错误结构
- 新增 pytest 单元测试，LLM 以 mock 注入，无密钥环境可全量运行

## Capabilities

### New Capabilities

- `doubt-answering`: 课堂疑问答疑能力。接收课堂上下文（标记时间点、转写文本窗口、可选课纲）生成针对性解释，支持携带历史消息的多轮追问，并以统一契约返回结构化结果或错误。

### Modified Capabilities

（无：代码库为空，无既有 spec）

## Impact

- 新增代码：`app/`（FastAPI 应用、路由、schema、服务、LLM 封装、Prompt 模板）、根目录 `main.py`、`tests/`
- 新增依赖：`fastapi`、`uvicorn`、`openai`、`pydantic-settings`、`pytest`、`httpx`（详见 `requirements.txt`）
- 运行环境变量：`OPENAI_API_KEY`、`OPENAI_BASE_URL`、`OPENAI_MODEL`、`PORT`、`LLM_TIMEOUT_SEC`
- 交付物：zip 代码包（根目录含 `main.py`、`requirements.txt`、`README.md`）提交星源 AgentKit
- 不涉及：客户端界面、会话持久化、流式输出、语音转写（均为后续迭代）
