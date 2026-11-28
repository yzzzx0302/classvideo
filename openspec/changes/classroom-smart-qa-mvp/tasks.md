# Tasks

## 0. 项目骨架
- [x] 创建 monorepo（npm workspaces）：apps/mobile、apps/admin、server、packages/shared
- [x] 配置 ESLint、Prettier（TypeScript 已配置）
- [x] packages/shared 定义共享类型与 API 契约

## 1. 后端（NestJS + mock）
- [x] 初始化 NestJS，接入 JSON 文件数据层
- [x] 实现班级、课程、录音分片、标记、问答的 CRUD 接口
- [x] 实现 mock 答疑生成器（三层结构 + 预置数据）
- [x] 内置 3 个测试班级与示例课程转写

## 2. 移动端（学生）
- [x] 初始化 Vite + Vue3 + Vant
- [x] 首页：课程列表
- [x] 录制页：分片录制、一键标记、上传失败提示与重试
- [x] 课程详情：标记点时间轴
- [x] 答疑页：提问输入 + 三层回答卡片 + 出处
- [x] 我的：课程历史

## 3. 网页端（管理）
- [x] 初始化 Vite + Vue3 + Element Plus
- [x] 班级管理（列表、学生）
- [x] 课程管理（列表、转写查看）
- [x] 答疑查看（按课程/标记查看问答）

## 4. 集成与验证
- [x] 前后端联调，走通端到端流程
- [x] 弱网续传：上传队列实现重试与断网补传，含 4 个单元测试
- [x] 三层回答与出处展示验证
- [x] Capacitor 打包 Android APK（app-debug.apk，4.05 MB，构建产物不入库）
