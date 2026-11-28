# Design

## Context

代码库为空仓库，目标是为“课间智录 MVP”交付一个可打包提交星源 AgentKit 的答疑 agent。动机与范围见 proposal.md；全部业务决策（无平台私有规范、OpenAI 兼容模型、请求带全量上下文、无状态、一次性 JSON）已在头脑风暴产物 `docs/superpowers/specs/2026-11-27-classroom-doubt-agent-design.md` 确认。设计约束：交付物是 zip 代码包，平台部署规范未知，因此必须采用最通用的部署形态（pip 依赖 + 一句启动命令 + HTTP 端口）。

## Goals / Non-Goals

**Goals:**

- 分层单体 FastAPI 服务：路由 / 校验 schema / 答疑编排服务 / LLM 客户端 / Prompt 模板各自独立可测试
- LLM 客户端仅依赖 OpenAI 兼容协议，通过依赖注入便于测试与替换
- 任何无密钥、无网络的环境都能安装依赖、启动服务并通过全部测试

**Non-Goals:**

- 流式输出、会话持久化、鉴权（见 proposal.md - Impact 的“不涉及”）
- 对星源 AgentKit 私有 API 的适配（等平台规范出来后以适配层接入）

## Decisions

1. **Python 3.11+ / FastAPI + Uvicorn（方案 A 分层单体）**
   - 理由：LLM 生态最全，Pydantic 校验免费获得 422 明细，zip 包形态通用。备选：单文件 main.py（方案 B，难维护）、含流式与存储的完整版（方案 C，超 MVP）。
2. **官方 `openai` Python SDK 封装为 `app/llm/client.py`**
   - 理由：天然支持 OpenAI 兼容端点（base_url 可配），超时与异常类型清晰，无需手写 HTTP。备选：裸 httpx 调用（少一个依赖，但要重复造重试与异常映射）。
3. **无状态会话：客户端全量回传 history**
   - 理由：与确认的 MVP 决策一致，水平扩展零成本；服务端不存任何状态，隐私面最小。
4. **Prompt 模板代码化存放于 `app/prompts/`**
   - 理由：助教人设与两类模板随代码版本管理，便于 review 与迭代；运行时按语言参数（默认 zh）拼装。
5. **配置集中 `app/config.py`（pydantic-settings）**
   - 理由：环境变量统一入口，缺密钥时仅答疑/追问接口降级报错，不阻止进程启动（健康检查需要）。
6. **同步 JSON 响应**
   - 理由：MVP 不使用 SSE；latencyMs 直接随响应返回，便于调用方观测。

## Risks / Trade-offs

- [平台打包规范未知，结构可能不符] → 采用最通用形态（根目录 main.py + requirements.txt + README），平台规范到位后只需增加适配文件，不改核心代码
- [LLM 课堂幻觉：回答脱离转写内容] → Prompt 明确要求仅依据提供的课堂上下文作答，不确定时声明不确定
- [题库依赖外部模型可用性与密钥] → 统一 502 错误结构 + 健康检查与 LLM 解耦 + 测试全程 mock
- [transcriptSnippet 过长导致 token 超限] → 请求体限制 snippet 长度上限（设计为 8k 字符），超限返回 422

## Migration Plan

首次交付，无迁移。部署：解压代码包 → `pip install -r requirements.txt` → 配置环境变量 → `python main.py`（uvicorn 启动）。回滚即替换为旧包。

## Open Questions

- 星源 AgentKit 的代码包规范（入口约定、端口约定、密钥注入方式）待平台文档确认后调整 README 与启动参数，不影响接口契约。
