# 学生端 Android 真机适配 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use subagent-driven-development (recommended) or executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 让学生端 H5 在 Android 真机 WebView 中正确显示、取得录音授权并能访问后端。

**Architecture:** 不新增依赖、不改接口契约。视口声明与安全区变量统一在 `index.html` + `src/styles/tokens.css` + `App.vue` 的全局样式里处理；接口基地址在 `src/api/client.ts` 中以构建期变量覆盖、缺省回退同源相对路径；录音错误语义在 `useRecorder.ts` 中分类后由视图层呈现。

**Tech Stack:** Vue 3 + Vite + Vant 4 + Capacitor 8（Android）、Vitest 2、TypeScript 5。

## Global Constraints

- 学生端源码只在 `apps/mobile` 内改动；`apps/admin`、`server`、`packages/shared` 的对外契约不变。
- 不新增 npm 运行时依赖，不引入 postcss 像素转换方案。
- 组件库默认样式不做全量改写，只做安全区相关的最小覆盖。
- 浏览器开发方式保持不变：接口缺省仍为相对 `/api`，走 Vite 代理。
- OpenSpec 变更目录 `openspec/changes/kcwork-turn-39761291` 为实现依据；完成后勾选 `tasks.md`。
- 所有改动留在工作区，不执行 git commit / push。

---

### Task 1: 接口基地址可配置

**Files:**
- Modify: `apps/mobile/src/api/client.ts`
- Create: `apps/mobile/src/api/client.spec.ts`、`apps/mobile/src/env.d.ts`、`apps/mobile/.env.example`

**Interfaces:**
- Produces: `resolveApiBase(): string`、`resolveRequestUrl(url: string): string`

- [ ] **Step 1: 写失败测试**（`client.spec.ts`）：未配置时 `resolveRequestUrl('/api/classes')` 返回 `/api/classes`；配置 `VITE_API_BASE` 后拼接到基地址；末尾斜杠被裁掉；`fetch` 抛错时 `api.getClasses()` 报「无法连接后台服务」。
- [ ] **Step 2: 运行 `npm test -w apps/mobile` 确认失败**（缺少导出）。
- [ ] **Step 3: 实现** `resolveApiBase`/`resolveRequestUrl`，`request()` 捕获网络异常并转成可读错误。
- [ ] **Step 4: 运行测试确认通过。**

### Task 2: 录音错误语义分类

**Files:**
- Modify: `apps/mobile/src/composables/useRecorder.ts`
- Create: `apps/mobile/src/composables/useRecorder.spec.ts`

**Interfaces:**
- Produces: `RecorderErrorKind = 'unsupported' | 'permission-denied' | 'unknown'`、`createRecorderError(kind, message): RecorderError`、`classifyRecorderError(error: unknown): RecorderError`

- [ ] **Step 1: 写失败测试**：`NotAllowedError`/`SecurityError` → `permission-denied`；`unsupported` 与 `permission-denied` 不同类；其他错误 → `unknown` 且保留原始信息；非 Error 值不抛异常。
- [ ] **Step 2: 运行测试确认失败。**
- [ ] **Step 3: 实现**分类函数，`start()` 在环境不支持时抛 `unsupported`，在 `getUserMedia` 失败时抛分类后的错误。
- [ ] **Step 4: 运行测试确认通过。**

### Task 3: 视口与安全区

**Files:**
- Modify: `apps/mobile/index.html`、`apps/mobile/src/main.ts`、`apps/mobile/src/App.vue`、`apps/mobile/src/views/*.vue`
- Create: `apps/mobile/src/styles/tokens.css`

**Interfaces:**
- Produces: CSS 变量 `--cqa-safe-top`、`--cqa-safe-bottom`、`--cqa-tabbar-height`、`--cqa-space-xs|sm|md|lg`、`--cqa-radius-md|lg`、`--cqa-font-note`、`--cqa-timer-size`。

- [ ] **Step 1: 视口**加 `viewport-fit=cover`。
- [ ] **Step 2: 新增 tokens.css** 并在 `main.ts` 引入。
- [ ] **Step 3: 五个页面的导航栏**启用 `safe-area-inset-top`，全局修正其左右操作区的纵向范围。
- [ ] **Step 4: 底部区域**：标签栏加安全区底部留白，`#app` 与答疑输入条按 `--cqa-tabbar-height + --cqa-safe-bottom` 让位。
- [ ] **Step 5: 构建验证** `npm run build -w apps/mobile` 通过。

### Task 4: 排版尺寸改用设计变量

**Files:**
- Modify: `apps/mobile/src/views/Record.vue`、`apps/mobile/src/views/Qa.vue`、`apps/mobile/src/views/Home.vue`、`apps/mobile/src/views/CourseDetail.vue`、`apps/mobile/src/views/Mine.vue`

- [ ] **Step 1:** 计时数字、卡片内边距、圆角、行内间距改用 tokens 变量（`clamp()` 表达的为相对尺寸）。
- [ ] **Step 2:** 复核无残留的固定像素补偿（`padding-bottom: 50px`、`bottom: 50px`、`font-size: 40px`）。

### Task 5: 录音权限声明与授权失败提示

**Files:**
- Modify: `apps/mobile/android/app/src/main/AndroidManifest.xml`、`apps/mobile/src/views/Record.vue`

- [ ] **Step 1:** 清单声明 `RECORD_AUDIO`。
- [ ] **Step 2:** 录制页区分「环境不支持」与「授权被拒」，被拒时弹出引导对话框，其余错误走轻提示。

### Task 6: 加载失败与重试入口

**Files:**
- Modify: `apps/mobile/src/views/Home.vue`、`apps/mobile/src/views/CourseDetail.vue`

- [ ] **Step 1:** 请求失败时渲染失败说明与「重试」按钮，而不是空白页。
- [ ] **Step 2:** 重试成功后恢复列表渲染。

### Task 7: 验证

- [ ] **Step 1:** `npm test -w apps/mobile` 全部通过。
- [ ] **Step 2:** `npm run lint`、`npm run format:check` 无新增告警。
- [ ] **Step 3:** `npm run build -w apps/mobile` 通过。
- [ ] **Step 4:** 真机验证（录音授权、数据加载、安全区、360dp/420dp 排版）由用户在设备上执行。
