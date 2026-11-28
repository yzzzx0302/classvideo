# Spec Delta

## Purpose

课堂疑问答疑能力：接收学生标记的疑问时间点与课堂上下文（转写文本窗口、可选课纲），生成针对性解释，并支持携带历史消息的多轮追问，供星源 AgentKit 平台以 HTTP 方式调用。

## ADDED Requirements

### Requirement: 标记答疑接口

系统 SHALL 提供 `POST /api/v1/doubt/answer`。请求 MUST 包含 courseId、markTimestampSec、transcriptSnippet，可包含 syllabus 与 language。成功时返回 explanation、建议追问列表、所用模型名与耗时；任一必填字段缺失或非法时拒绝请求。

#### Scenario: 正常生成标记答疑

- **WHEN** 调用方提交包含 courseId、markTimestampSec 与 transcriptSnippet 的有效请求
- **THEN** 服务返回 200，响应体包含 answerId、非空 explanation、suggestedFollowups 数组、model 与 latencyMs

#### Scenario: 缺少必填字段

- **WHEN** 请求缺少 courseId、markTimestampSec 或 transcriptSnippet 中任一字段
- **THEN** 服务返回 422，错误结构指明缺失字段，且不发起 LLM 调用

### Requirement: 追问对话接口

系统 SHALL 提供 `POST /api/v1/chat`。请求 MUST 包含 sessionId、courseId、question 与 history 数组（role + content），可携带标记答疑上下文（markTimestampSec、transcriptSnippet、syllabus）。服务端 MUST NOT 保存会话状态。

#### Scenario: 携带历史完成追问

- **WHEN** 调用方提交含 sessionId、question 与非空 history 的有效请求
- **THEN** 服务返回 200，响应体包含非空 reply、model 与 latencyMs，且不存储任何会话数据

#### Scenario: 历史消息结构非法

- **WHEN** history 中任一消息缺少 role 或 content
- **THEN** 服务返回 422 并指明非法消息位置，且不发起 LLM 调用

### Requirement: 健康检查

系统 SHALL 提供 `GET /healthz` 返回服务存活状态，该接口 MUST NOT 依赖 LLM 可用性。

#### Scenario: 健康检查不依赖模型

- **WHEN** LLM 服务不可用时请求 GET /healthz
- **THEN** 服务仍返回 200 且响应体为 {"status": "ok"}

### Requirement: 课堂上下文注入

生成解释或回复时，系统 SHALL 将请求携带的 transcriptSnippet（及存在的 syllabus、markTimestampSec）注入发给模型的上下文，使回答锚定课堂内容。

#### Scenario: 上下文进入提示词

- **WHEN** 请求携带 transcriptSnippet 与 syllabus
- **THEN** 发给模型的消息包含转写文本、课纲与标记时间点信息

### Requirement: 模型配置与密钥管理

系统 SHALL 通过环境变量读取 OPENAI_API_KEY、OPENAI_BASE_URL 与 OPENAI_MODEL。代码包内 MUST NOT 包含任何密钥；未配置密钥时服务可启动，但答疑与追问接口返回统一错误。

#### Scenario: 缺少密钥时的行为

- **WHEN** 未配置 OPENAI_API_KEY 时调用答疑或追问接口
- **THEN** 服务返回 502 统一错误结构，且 GET /healthz 仍返回 200

### Requirement: 统一错误结构

系统 SHALL 对业务错误返回统一结构 {"error": {"code", "message"}}。LLM 超时或调用失败时返回 502；请求校验失败时返回 422 并保留字段错误明细。

#### Scenario: LLM 调用失败

- **WHEN** LLM 调用超时或返回错误
- **THEN** 服务返回 502，响应体为统一错误结构，不泄露密钥与堆栈细节

#### Scenario: 请求校验失败

- **WHEN** 请求体字段类型非法
- **THEN** 服务返回 422，错误信息包含字段级错误明细

### Requirement: 服务可打包部署

系统 SHALL 以代码包形式交付：根目录含启动入口 main.py、requirements.txt 与 README.md。按 README 完成依赖安装与环境变量配置后 MUST 可直接启动并通过 GET /healthz 探活。

#### Scenario: 全新环境启动

- **WHEN** 在无源码改动的全新环境按 README 安装依赖并启动
- **THEN** 服务监听配置端口且 GET /healthz 返回 {"status": "ok"}
