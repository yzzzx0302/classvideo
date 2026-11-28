# Design

## 概述

本变更不新增功能，只让既有学生端 H5 在 Android 真机 WebView 中正确运行。Capacitor 打包的仍是 `vite build` 的产物（`apps/mobile/capacitor.config.ts` 的 `webDir: 'dist'`），因此适配工作集中在四个方面：视口与安全区、系统权限、接口寻址、排版单位。四项互相独立，可以分步合入、独立验证。

## 现状问题与证据

- `apps/mobile/index.html:5`：viewport 无 `viewport-fit=cover`，全仓无 `env(safe-area-inset-*)`。
- `apps/mobile/android/variables.gradle`：`targetSdkVersion = 36`，Android 15+ 强制边到边，安全区问题必然出现。
- `apps/mobile/android/app/src/main/AndroidManifest.xml`：仅 `android.permission.INTERNET`。
- `apps/mobile/src/composables/useRecorder.ts:44`：录音走 `navigator.mediaDevices.getUserMedia({ audio: true })`。
- `apps/mobile/src/api/client.ts`：请求地址来自 `packages/shared` 的 `ApiRoutes`，均为相对路径 `/api/...`，开发期依赖 Vite `server.proxy`。
- 硬编码像素：`apps/mobile/src/App.vue:19`（`padding-bottom: 50px`）、`apps/mobile/src/views/Qa.vue:112`（`bottom: 50px`、`padding-bottom: 70px`）、`apps/mobile/src/views/Record.vue:128`（`font-size: 40px`）；仓库无 postcss 配置。

## 架构与改动点

```
apps/mobile
├── index.html                    # 视口声明（viewport-fit=cover）
├── src/styles/tokens.css         # 新增：安全区与设计变量
├── src/App.vue                   # 标签栏底部安全区留白
├── src/views/Record.vue          # 顶部/底部安全区、计时字号、授权失败提示
├── src/views/Home.vue            # 列表加载失败与重试
├── src/views/CourseDetail.vue    # 列表加载失败与重试
├── src/views/Qa.vue              # 输入条底部安全区
├── src/api/client.ts             # 接口基地址（VITE_API_BASE，回退 /api）
├── src/composables/useRecorder.ts# 区分「不支持」与「授权被拒」的错误语义
└── android/app/src/main/AndroidManifest.xml   # 录音权限声明
```

数据流不变：页面 → `src/api/client.ts` → 接口基地址 + `ApiRoutes` → 后端。变化只在基地址来源：由「始终相对路径」变为「构建期变量优先，缺省回退相对路径」。

## 技术决策

1. 视口与安全区：`viewport-fit=cover` 配合 `env(safe-area-inset-top/bottom)`，封装为 `--cqa-safe-top` / `--cqa-safe-bottom` 变量，由顶部导航与底部固定区域消费。未采用「为状态栏预留固定高度」，因其在 `targetSdk 36` 的边到边策略下不可靠。
2. 录音权限：清单声明 `RECORD_AUDIO`，复用 Capacitor 内置的 WebView 权限回调在运行时向系统申请。不新增 Capacitor 插件，避免本期扩大依赖面。
3. 接口寻址：新增 `VITE_API_BASE`（默认空字符串）。`client.ts` 以 `import.meta.env.VITE_API_BASE` 拼接 `ApiRoutes`；为空时保持相对路径，开发代理照旧。未采用 `capacitor.config` 的 `server.url`，因其会让整包强依赖网络。
4. 排版自适应：抽出设计变量（间距、圆角、字号），关键尺寸使用 `clamp()` 与相对单位，替换现有硬编码补偿。不引入 `postcss-px-to-viewport`，避免连带改写组件库样式与新增构建依赖。

## 兼容性矩阵

| 维度 | 取值范围 | 适配手段 |
| --- | --- | --- |
| 最小系统 | Android 7.0（minSdk 24） | 使用 WebView 均支持的 CSS 能力，不用实验特性 |
| 目标系统 | Android 16（targetSdk 36） | 以安全区变量应对强制边到边 |
| 顶部形态 | 挖孔 / 刘海 / 无 | `env(safe-area-inset-top)`，为 0 时无额外空白 |
| 底部导航 | 手势条 / 三键 | `env(safe-area-inset-bottom)`，为 0 时无额外空白 |
| 屏幕宽度 | 320–480dp | 设计变量 + `clamp()`，关键数字与卡片不溢出 |
| 浏览器 | 桌面 Chrome（开发期） | 相对路径与 Vite 代理保持不变 |

## 验收标准

1. 真机顶栏完整可见，底部标签栏与输入条位于手势条上方且可点击。
2. 首次录音弹出麦克风授权；拒绝后出现引导提示，页面可继续操作，按钮可重试。
3. 配置后端地址的真机包能加载班级与课程列表；后端不可达时显示失败与重试，而非空白。
4. 360dp 与 420dp 宽度下无溢出、无横向滚动。
5. 浏览器端交互与改造前一致，现有单元测试通过。

## 测试策略

- 单元：`useRecorder` 在「不支持录音」与「授权被拒」两种错误下返回可区分的错误语义。
- 组件/交互：列表加载失败时渲染重试入口；接口基地址为空时请求路径仍为相对 `/api`。
- 回归：`npm test -w apps/mobile`（现有上传队列测试）继续通过。
- 真机：录制授权、数据加载、安全区、两种屏宽四项人工验证，记录机型与结果。

## 风险与未决项

- 安全区最终表现依赖真机，浏览器无法完全模拟；厂商 ROM 的边到边实现可能略有差异。
- 真机访问后端需要手机与后端同一局域网，演示前需确认网络可达。
- 键盘遮挡输入框、字号是否覆盖完整设计稿基准，列为待定项，不影响本次结构。
