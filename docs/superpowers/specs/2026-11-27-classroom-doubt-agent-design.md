# 课间智录 MVP · 课堂标记疑问 Agent 答疑服务设计（头脑风暴产物）

- 日期：2026-11-27
- 关联需求：课堂智能答疑 · 课间智录（移动端）MVP：课堂一键标记疑问与 agent 答疑
- 目标代码库：`C:\Users\24359\Desktop\agentcode`（产物打成 zip 提交至星源 AgentKit 平台）
- 状态：已确认（用户在会话中对下述全部决策点头）

## 1. 背景与目标

课堂场景下，学生在听课过程中对“没听懂”的时刻一键标记疑问。本服务是该能力背后的答疑 agent：接收标记点与课堂上下文，自动生成针对性解释，并支持学生继续追问。产物是与平台私有 API 解耦的独立 HTTP 服务代码包，便于适配星源 AgentKit 的通用部署要求。

## 2. 已确认决策（头脑风暴结果）

| 主题 | 决策 | 未选方案 |
| --- | --- | --- |
| 平台规范 | 无官方文档，按通用部署形态：HTTP 服务入口 + `requirements.txt` + 启动脚本 + README | 等待平台文档 |
| 答疑形态 | 标记驱动 + 可追问：标记答疑接口输出解释与建议追问，另提供多轮对话接口 | 纯问答 / 仅单轮解释 |
| 模型接入 | OpenAI 兼容接口，`OPENAI_API_KEY` / `OPENAI_BASE_URL` / `OPENAI_MODEL` 环境变量配置 | 平台内置模型 |
| 上下文来源 | 请求体携带全量上下文（courseId、标记时间戳、转写文本窗口、可选课纲），服务端不存材料 | 材料随包 / 调外部服务 |
| 会话管理 | 无状态：请求携带 sessionId 与历史消息，服务端不持久化 | 内存 / SQLite |
| 输出形态 | 一次性 JSON 返回 | SSE 流式 / 双模式 |
| 技术栈 | 方案 A：Python 3.11+ / FastAPI + Uvicorn，分层目录结构 | 单文件极简 / 含流式与存储的完整版 |

## 3. 范围（MVP）

- `POST /api/v1/doubt/answer`：标记答疑
- `POST /api/v1/chat`：追问对话（客户端回传历史）
- `GET /healthz`：健康检查
- OpenAI 兼容 LLM 客户端封装（超时、错误处理）
- 助教角色 Prompt 模板（system + 标记答疑模板 + 追问模板）
- 请求校验（Pydantic）与 LLM 故障统一错误结构
- pytest 单元测试（LLM 以 mock 注入，无密钥环境可全量运行）

## 4. 非目标（后续迭代）

- SSE 流式输出、服务端会话持久化、鉴权与用户隔离
- 课堂材料存储与检索（RAG）、语音转写处理
- 移动端 / 前端界面

## 5. 架构设计（方案 A）

```text
agentcode/
├── main.py               # 平台通用启动入口（uvicorn）
├── requirements.txt
├── README.md             # 打包、部署与环境变量说明
├── app/
│   ├── main.py           # FastAPI 应用工厂
│   ├── config.py         # 环境变量配置（pydantic-settings）
│   ├── routers/          # doubt / chat / health 路由
│   ├── schemas/          # Pydantic 请求/响应模型
│   ├── services/         # DoubtAnswerService：上下文编排与生成
│   ├── llm/              # OpenAI 兼容客户端封装
│   └── prompts/          # 助教人设与 Prompt 模板
└── tests/                # pytest，LLM mock
```

数据流：

1. `doubt/answer`：请求体 → 校验 → 组装上下文（转写窗口 + 课纲 + 标记点）→ Prompt → LLM → `{explanation, suggestedFollowups[]}`。
2. `chat`：`{sessionId, history[], question, 课堂上下文}` → Prompt（带历史）→ LLM → `{reply}`。

## 6. API 契约（草案，正式以 OpenSpec 规格为准）

- `POST /api/v1/doubt/answer`
  - 入参：`courseId`、`markTimestampSec`、`transcriptSnippet`、`syllabus?`、`language?`（默认 `zh`）
  - 出参：`answerId`、`explanation`、`suggestedFollowups[]`、`model`、`latencyMs`
- `POST /api/v1/chat`
  - 入参：`sessionId`、`courseId`、`question`、`history[{role, content}]`、`transcriptSnippet?`、`syllabus?`、`markTimestampSec?`
  - 出参：`reply`、`model`、`latencyMs`
- `GET /healthz` → `{"status": "ok"}`
- 统一错误结构：`{"error": {"code": "...", "message": "..."}}`

## 7. 配置与环境变量

- `OPENAI_API_KEY`（必填）、`OPENAI_BASE_URL`（默认官方端点）、`OPENAI_MODEL`（默认 `gpt-4o-mini`）
- `PORT`（默认 8000）、`LLM_TIMEOUT_SEC`（默认 30）
- 密钥只经环境变量注入，不写入代码包

## 8. 错误处理与降级

- 请求体校验失败 → 422，返回字段错误明细
- LLM 超时 / 限流 / 5xx / 密钥缺失 → 502，统一错误结构，服务端记日志
- 健康检查不依赖 LLM，避免平台探活被模型故障拖垮

## 9. 测试策略

- pytest + httpx，LLM 客户端以依赖注入方式替换为 mock
- 覆盖：健康检查、标记答疑正常流、追问正常流、校验失败、LLM 故障返回 502
- 无 API 密钥环境可运行全部测试

## 10. 验收标准

1. `pip install -r requirements.txt` 后可启动服务，`GET /healthz` 返回 `{"status":"ok"}`
2. 配置有效环境变量时 `doubt/answer` 与 `chat` 返回符合契约的 JSON；LLM 故障路径返回 502 统一错误结构
3. zip 打包后根目录含 `main.py`、`requirements.txt`、`README.md`
4. `pytest` 全部通过

## 11. 后续衔接

本产物交由 OpenSpec 生成正式变更规格（change：`add-classroom-doubt-agent`，位于 `C:\Users\24359\Desktop\agentcode\openspec\changes\add-classroom-doubt-agent\`），实现计划与任务以该规格为准。
