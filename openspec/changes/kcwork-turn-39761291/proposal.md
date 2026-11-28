# Proposal

## Why

学生端 H5 目前只在桌面浏览器与 localhost 下验证过。打包成正式 Android 真机包后，会依次出现四类问题：顶部导航被状态栏遮挡、底部标签栏与手势条重叠；一键标记录音因缺少麦克风权限被系统拒绝；接口使用相对路径，真机包内打不到后端，页面有壳无数据；手写样式全为固定像素，小屏偏大、宽屏过度留白。本变更补齐真机运行环境适配，不改动任何业务功能与接口契约。

## What Changes

- 视口与安全区：声明 `viewport-fit=cover`，为顶部导航与底部固定区域（标签栏、答疑输入条、录制操作区）提供安全区留白，兼容手势导航与三键导航。
- 录音权限：Android 清单声明录音权限，首次使用由系统弹窗授权；授权被拒绝时给出可理解提示与重试引导，不再静默失败。
- 接口寻址：学生端接口基地址改为构建期可配置，未配置时回退同源相对路径 `/api`，浏览器开发方式保持不变；后端不可达时呈现失败与重试入口。
- 排版自适应：抽出统一设计变量，关键尺寸改用相对单位表达，替换硬编码的像素补偿值；组件库默认样式不做全量改写。
- 不改动：路由形态与页面结构、业务交互流程、后端接口契约、桌面管理端。

## Capabilities

### New Capabilities

- `mobile-device-adaptation`：学生端在 Android 真机 WebView 下的视口与安全区适配、录音权限获取与失败反馈、接口地址寻址，以及多机型排版自适应能力。

### Modified Capabilities

（无。`course-recording`、`question-answering`、`class-admin` 的行为契约不变，本变更只补运行环境适配。）

## Impact

- 影响代码：`apps/mobile`（`index.html`、`src/App.vue`、`src/views/*`、`src/api/client.ts`、`src/composables/useRecorder.ts`、Vite 配置、`android/app/src/main/AndroidManifest.xml`）。
- 不影响：`apps/admin`、`server`、`packages/shared` 的对外契约与接口路径。
- 新增配置：学生端构建期接口基地址环境变量；Android 录音权限声明。
- 风险：安全区与权限行为最终只能在真机确认；不同 Android 版本与厂商 ROM 的边到边策略存在差异。
