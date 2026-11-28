# 课间智录（ClassVideo）

课堂场景的答疑应用：学生上课时全程录音，遇到不懂的地方一键标记时间点；课间打开标记直接提问，获得带出处的「结论 / 依据 / 易错点」三层答疑。教师和管理方可在网页端查看班级、课程与学生问答。

## 目录结构

```
agentcode/
├── apps/
│   ├── mobile/      # 学生端（Vue3 + Vant）
│   └── admin/       # 管理端（Vue3 + Element Plus）
├── server/          # 后端（NestJS + JSON 数据层，mock）
├── packages/
│   └── shared/      # 共享类型与 API 路径常量
├── openspec/        # 规格变更（proposal / design / tasks / specs）
└── docs/            # 设计文档与实现计划
```

## 环境要求

- Node.js ≥ 18.18（开发环境使用 v24）
- npm ≥ 10（使用 npm workspaces）

## 快速开始

```bash
# 1. 安装依赖
npm install

# 2. 构建共享包（前端引用了 packages/shared 的产物）
npm run build:shared

# 3. 分别在不同终端启动
npm run dev:server   # 后端 API
npm run dev:mobile   # 学生端
npm run dev:admin    # 管理端
```

## 端口

| 服务     | 地址                      | 说明                     |
| -------- | ------------------------- | ------------------------ |
| 后端 API | http://127.0.0.1:3100/api | NestJS，前缀 `/api`      |
| 学生端   | http://127.0.0.1:5173/    | 移动端 H5，已代理 `/api` |
| 管理端   | http://127.0.0.1:5174/    | 后台管理，已代理 `/api`  |

## 常用脚本

| 命令                   | 作用                                |
| ---------------------- | ----------------------------------- |
| `npm run build:shared` | 编译共享包到 `packages/shared/dist` |
| `npm run dev:server`   | 启动后端（ts-node，无热重载）       |
| `npm run dev:mobile`   | 启动学生端开发服务器                |
| `npm run dev:admin`    | 启动管理端开发服务器                |
| `npm run lint`         | ESLint 检查全部代码                 |
| `npm run lint:fix`     | ESLint 自动修复                     |
| `npm run format`       | Prettier 格式化                     |
| `npm run format:check` | 校验格式是否符合规范                |

## 技术栈

- 前端：Vue 3、Vite、Vant 4（学生端）、Element Plus（管理端）
- 后端：NestJS、TypeScript、JSON 文件数据层
- 工程：npm workspaces、ESLint 10（flat config）、Prettier 3

## 数据说明

- 后端为 mock 实现，数据写入 `server/data/db.json`，该文件已加入 `.gitignore`，首次启动自动写入种子数据。
- 内置 3 个测试班级（初二（3）班-数学、高一（1）班-物理、初三（2）班-化学）与 1 门示例课程。
- 答疑接口为预置关键词匹配，接入真实模型时替换 `server/src/modules/answer.mock.ts` 即可，接口形态不变。

## 规格与设计

- `openspec/changes/classroom-smart-qa-mvp/`：应用端（学生端 / 管理端 / mock 后端）规格。
- `openspec/changes/add-classroom-doubt-agent/`：答疑 agent 服务规格（Python + FastAPI，供星源 AgentKit 调用）。
- `docs/superpowers/specs/`：设计文档；`docs/superpowers/plans/`：实现计划。

规格校验命令：

```bash
openspec validate classroom-smart-qa-mvp --type change --no-interactive
```

## 测试

```bash
npm test -w apps/mobile
```

覆盖学生端上传队列的弱网行为：顺序上传、失败重试、超过重试上限、状态上报。

## 移动端打包（Android）

已接入 Capacitor，Android 工程位于 `apps/mobile/android`。

```bash
# 1. 构建 web 资源
npm run build -w apps/mobile

# 2. 同步到 Android 工程
npx --prefix apps/mobile cap sync android

# 3. 构建 APK（需要 JDK 21 与 Android SDK）
cd apps/mobile/android
gradlew.bat assembleDebug        # macOS / Linux 用 ./gradlew assembleDebug
```

产物路径：`apps/mobile/android/app/build/outputs/apk/debug/app-debug.apk`，构建产物已在 `.gitignore` 中排除。

> 注意：Gradle 8 不支持 Java 25，本机 JDK 过新会报 `Unsupported class file major version 69`，请使用 JDK 21，并在构建前设置 `JAVA_HOME` 与 `ANDROID_HOME`。

## 注意事项

- 录音涉及师生隐私：正式使用前需页面上明示并取得授权，音频默认保留 30 天后自动清理。
- 学生端录音依赖浏览器麦克风权限，需在 HTTPS 或 localhost 下运行。
