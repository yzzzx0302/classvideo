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

## 真机网络策略：混合内容与 cleartext

首次真机验证时首页报「无法连接后台服务」，设备日志给出原因：页面源为 `https://localhost`（Capacitor 的 `server.androidScheme` 默认 `https`），而演示后端是局域网 HTTP，请求被判为 mixed content 直接阻断。

机制与证据：

- `@capacitor/android` 的 `Bridge.java:605-609` 仅在 `isMixedContentAllowed()` 为真时设置 `MIXED_CONTENT_ALWAYS_ALLOW`，`android.allowMixedContent` 默认 `false`。
- API 28 起 cleartext HTTP 默认禁止；`@capacitor/cli` 的 `server.cleartext` 只作用于 cordova 插件清单，应用自身的放行需要清单声明 `android:usesCleartextTraffic="true"`。

采用的处理：`apps/mobile/capacitor.config.ts` 打开 `android.allowMixedContent`，`AndroidManifest.xml` 声明 `android:usesCleartextTraffic="true"`。两项均标注仅用于本地演示；正式发布应把基地址换成 HTTPS 并移除，届时无需任何放行。

复验方式：`adb logcat` 中不再出现 Mixed Content 阻断，且首页渲染出课程列表。

补充观察：设备日志中存在 `E/Capacitor/Console: Error injecting safe area CSS: TypeError: Cannot read properties of null (reading 'style')`，来自 `@capacitor/android` 的 `SystemBars.injectSafeAreaCSS()`——它在 `document.documentElement` 尚未建立时执行注入。该报错不影响本方案的取值方式：安全区尺寸统一用 WebView 原生的 `env(safe-area-inset-*)`（配合 `viewport-fit=cover`），不依赖 Capacitor 注入的 `--safe-area-inset-*` 变量。

## 演示期接口寻址：多候选地址 + USB 反代

现象：把局域网地址烘进安装包后，电脑一旦换网络（实测从 `192.168.43.42` 变为 `10.216.99.33`），手机仍停在热点网段，两端互不可达，App 表现为一直「加载中」。

处理：

- `VITE_API_BASE` 支持逗号分隔的多个候选地址，客户端按顺序尝试，**仅网络层失败**时切换到下一个（HTTP 错误说明地址正确，直接反馈，不再回退）。
- 演示默认把 `http://localhost:3100` 放在首位，配合 `adb reverse tcp:3100 tcp:3100` 走 USB 通道，不再依赖 Wi-Fi 网段；局域网地址作为后续候选，拔掉 USB 时仍有机会命中。
- 附带确认：Chrome 不把 `http://localhost` 视为混合内容，因此该路径下设备日志不再出现 Mixed Content 记录。

## 录音权限：为什么授权了仍被判为拒绝

真机上出现「允许了麦克风却提示授权被拒」。原因是 WebView 的录音权限请求需要两条系统权限同时具备：

- `@capacitor/android` 的 `BridgeWebChromeClient.java:107-110` 在收到 `AUDIO_CAPTURE` 请求时，把 `MODIFY_AUDIO_SETTINGS` 与 `RECORD_AUDIO` 一起提交给系统；
- 结果判定为「全部授予才放行」（同文件 `59-66`），任一条为 false 就调用 `request.deny()`；
- 此前清单只声明了 `RECORD_AUDIO`，未声明的 `MODIFY_AUDIO_SETTINGS` 会被系统直接判为拒绝，于是整体判定为未授予，`getUserMedia` 抛 `NotAllowedError`，前端按既有分类提示「授权被拒」。
- 设备日志印证：`cr_media: Requires MODIFY_AUDIO_SETTINGS and RECORD_AUDIO. No audio device will be available for recording`。

处理：清单补声明 `MODIFY_AUDIO_SETTINGS`，前端分类逻辑无需改动。已授予系统权限的场景下不再重复弹窗。
