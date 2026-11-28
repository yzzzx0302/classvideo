# Tasks

## 1. 项目骨架与依赖

- [ ] 1.1 建立 `app/`（含 routers、schemas、services、llm、prompts 子包）与 `tests/` 目录结构及 `__init__.py`，验证目录齐备可被 Python 导入
- [ ] 1.2 编写 `requirements.txt`（fastapi、uvicorn、openai、pydantic-settings、pytest、httpx），验证 `pip install -r requirements.txt` 成功
- [ ] 1.3 编写根目录 `main.py` 启动入口（按 PORT 环境变量启动 uvicorn）与 `app/main.py` 应用工厂，验证未配置密钥时服务也能启动且 `GET /healthz` 返回 200

## 2. 配置与 LLM 客户端

- [ ] 2.1 实现 `app/config.py`（OPENAI_API_KEY、OPENAI_BASE_URL、OPENAI_MODEL、PORT、LLM_TIMEOUT_SEC），编写配置默认值与环境变量覆盖的单测并验证通过
- [ ] 2.2 实现 `app/llm/client.py`（OpenAI SDK 封装：超时、异常归一化为内部 LLMError），编写 mock 测试覆盖成功、超时与调用失败，验证全部通过

## 3. Prompt 与答疑服务

- [ ] 3.1 编写 `app/prompts/` 助教人设 system、标记答疑模板、追问模板，验证模板渲染函数将 transcriptSnippet、syllabus、markTimestampSec 注入输出
- [ ] 3.2 实现 `app/services/` 答疑编排服务（组装上下文 → 调 LLM → 解析 explanation 与 suggestedFollowups → 生成 answerId 与 latencyMs），通过注入 mock LLM 的单测验证正常流与 LLM 故障流

## 4. HTTP 接口与错误处理

- [ ] 4.1 定义 `app/schemas/` 请求/响应模型（doubt/answer、chat、统一错误结构，transcriptSnippet 长度上限 8k 字符），验证非法请求返回 422 且含字段明细
- [ ] 4.2 实现 `POST /api/v1/doubt/answer` 路由并接入服务层，验证契约场景：正常返回 explanation 与 suggestedFollowups；缺必填字段返回 422 且不发起 LLM 调用
- [ ] 4.3 实现 `POST /api/v1/chat` 路由，验证携带 history 与 question 返回 reply，且服务端不保存任何会话状态
- [ ] 4.4 注册全局异常处理，验证 LLM 故障返回 502 统一错误结构且不泄露密钥与堆栈；密钥缺失时答疑/追问返回 502 而 healthz 仍 200

## 5. 交付物与集成验证

- [ ] 5.1 编写 `README.md`（打包方式、环境变量、启动命令、接口示例），验证按 README 在全新虚拟环境中可完成安装与启动
- [ ] 5.2 运行全部 pytest 与 `openspec validate add-classroom-doubt-agent --type change --strict --no-interactive`，验证测试全绿且校验通过
- [ ] 5.3 将代码打成 zip 包演练，验证解压后根目录含 main.py、requirements.txt、README.md 且服务可启动
