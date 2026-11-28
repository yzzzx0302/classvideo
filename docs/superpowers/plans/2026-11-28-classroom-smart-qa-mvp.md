# 课间智录 MVP 实现计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 交付一个可运行的学生端移动 Web App、网页管理端与 mock 后端，跑通「录制 → 标记 → 提问 → 三层回答」闭环。

**Architecture:** npm workspaces 单仓多包。`server` 提供 REST API 与 mock 数据源；`apps/mobile` 为 Vue3 + Vant 学生端（后续用 Capacitor 打包）；`apps/admin` 为 Vue3 + Element Plus 管理端；`packages/shared` 存放共享类型与常量。

**Tech Stack:** TypeScript、Vue 3、Vite、Vant 4、Element Plus、NestJS、better-sqlite3（或 JSON 文件）、npm workspaces。

## 全局约束

- 包管理器使用 npm（本机无 pnpm），统一 npm workspaces。
- 所有对外路径以 `/api` 开头。
- 答疑返回固定三层字段：`conclusion`、`reasoning`、`pitfall`，外加 `citations` 数组。
- 不引入外部数据库服务，mock 数据落本地文件。
- 不自动 git 提交；变更留在工作区。

---

## 文件结构

- `package.json`：根工作区配置
- `packages/shared/src/types.ts`：领域类型（Class/Course/Mark/Question/Answer）
- `packages/shared/src/api.ts`：接口路径常量
- `server/src/main.ts`：NestJS 引导与 CORS
- `server/src/data/store.ts`：JSON 文件数据层与种子数据
- `server/src/modules/*`：classes、courses、marks、questions 控制器
- `apps/mobile/src/views/*`：Home、Record、CourseDetail、Qa、Mine
- `apps/mobile/src/api/client.ts`：请求封装
- `apps/admin/src/views/*`：Classes、Courses、QaReview

---

## Task 1: 工作区骨架与共享类型

**Files:**
- Create: `package.json`
- Create: `packages/shared/package.json`
- Create: `packages/shared/tsconfig.json`
- Create: `packages/shared/src/types.ts`
- Create: `packages/shared/src/index.ts`

**Interfaces:**
- Produces: `Class`、`Course`、`RecordingChunk`、`Mark`、`Question`、`Answer`、`ApiAnswer`

- [ ] **Step 1:** 写 `packages/shared/src/types.ts`，定义上述类型。
- [ ] **Step 2:** 根 `package.json` 配置 `workspaces: ["packages/*","apps/*","server"]`。
- [ ] **Step 3:** 运行 `npm install` 验证工作区解析成功。
- [ ] **Step 4:** 运行 `npx tsc -p packages/shared --noEmit` 验证类型编译通过。

## Task 2: 后端 mock 数据层

**Files:**
- Create: `server/package.json`
- Create: `server/tsconfig.json`
- Create: `server/src/data/seed.ts`
- Create: `server/src/data/store.ts`

**Interfaces:**
- Produces: `store.getClasses()`、`store.getCourses(classId)`、`store.addChunk(courseId, chunk)`、`store.addMark(courseId, mark)`、`store.addQuestion(markId, q)`、`store.addAnswer(questionId, a)`

- [ ] **Step 1:** 写 `seed.ts`，含 3 个测试班级与 1 门示例课程（含转写文本）。
- [ ] **Step 2:** 写 `store.ts`，读写 JSON 文件、首次运行写入种子。
- [ ] **Step 3:** 单元测试：`store.getClasses()` 返回 3 条。

## Task 3: 后端 API

**Files:**
- Create: `server/src/main.ts`
- Create: `server/src/modules/classes.controller.ts`
- Create: `server/src/modules/courses.controller.ts`
- Create: `server/src/modules/marks.controller.ts`
- Create: `server/src/modules/questions.controller.ts`
- Create: `server/src/modules/answer.mock.ts`

**Interfaces:**
- Produces: 全部 `/api/*` 接口；`answer.mock.ts` 导出 `mockAnswer(question): ApiAnswer`

- [ ] **Step 1:** 实现 classes/courses/marks/questions 四组 REST 接口。
- [ ] **Step 2:** 实现 `mockAnswer`，按关键词返回三层结构，含 citations。
- [ ] **Step 3:** 启动服务，`curl /api/classes` 返回 3 条。
- [ ] **Step 4:** `curl -X POST /api/marks/:id/questions` 后 `POST /api/questions/:id/answers` 返回三层字段。

## Task 4: 移动端骨架与请求层

**Files:**
- Create: `apps/mobile/package.json`
- Create: `apps/mobile/vite.config.ts`
- Create: `apps/mobile/src/main.ts`
- Create: `apps/mobile/src/router.ts`
- Create: `apps/mobile/src/api/client.ts`

**Interfaces:**
- Produces: `api.getCourses()`、`api.createMark()`、`api.ask()`、`api.getAnswers()`

- [ ] **Step 1:** 初始化 Vite + Vue3 + Vant + vue-router。
- [ ] **Step 2:** 写 `client.ts`，baseURL 指向后端。
- [ ] **Step 3:** `npm run dev -w apps/mobile` 起服务，首页可访问。

## Task 5: 移动端核心页面

**Files:**
- Create: `apps/mobile/src/views/Home.vue`
- Create: `apps/mobile/src/views/Record.vue`
- Create: `apps/mobile/src/views/CourseDetail.vue`
- Create: `apps/mobile/src/views/Qa.vue`
- Create: `apps/mobile/src/views/Mine.vue`
- Create: `apps/mobile/src/composables/useRecorder.ts`

**Interfaces:**
- Consumes: `api.*`
- Produces: `useRecorder()` 返回 `{ start, pause, resume, stop, onMark, elapsed, uploading }`

- [ ] **Step 1:** `Home.vue` 课程列表。
- [ ] **Step 2:** `useRecorder.ts` 用 MediaRecorder 分片（30 秒）+ 分片上传 + 本地暂存。
- [ ] **Step 3:** `Record.vue` 录制页，一键标记按钮。
- [ ] **Step 4:** `CourseDetail.vue` 标记时间轴。
- [ ] **Step 5:** `Qa.vue` 提问 + 三层回答卡片。
- [ ] **Step 6:** `Mine.vue` 历史列表。
- [ ] **Step 7:** 浏览器移动端模拟器走通全流程。

## Task 6: 网页管理端

**Files:**
- Create: `apps/admin/package.json`
- Create: `apps/admin/vite.config.ts`
- Create: `apps/admin/src/views/Classes.vue`
- Create: `apps/admin/src/views/Courses.vue`
- Create: `apps/admin/src/views/QaReview.vue`

**Interfaces:**
- Consumes: 后端 `/api/*`

- [ ] **Step 1:** 初始化 Vite + Vue3 + Element Plus。
- [ ] **Step 2:** `Classes.vue` 班级列表与学生。
- [ ] **Step 3:** `Courses.vue` 课程与转写查看。
- [ ] **Step 4:** `QaReview.vue` 按课程查看问答。

## Task 7: 联调与验收

- [ ] **Step 1:** 三端同时启动，走通端到端流程。
- [ ] **Step 2:** 验证三层结构完整率与出处覆盖。
- [ ] **Step 3:** 验证弱网分片补齐（手动断网测试）。
- [ ] **Step 4:** 记录实际测试结果。

---

## 自审

- 需求覆盖：FR-1~FR-8 分别落在 Task 5（录制/标记/列表/答疑）、Task 6（班级/课程管理）。
- 无占位符残留。
- 类型命名前后一致（conclusion/reasoning/pitfall/citations）。
- 不含提交步骤，符合「变更留在工作区」要求。
