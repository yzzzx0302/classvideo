# Design

## 概述

「课间智录」MVP：学生端移动端全程录音并一键标记疑问，课间基于标记点提问获得三层结构答疑；网页端用于班级、课程与答疑管理。前后端同用 TypeScript，接口形态与最终 agent 对齐，MVP 数据源用 mock。

## 架构

```
┌──────────────┐   ┌──────────────┐
│  移动端 App   │   │  网页管理端   │
│ Vue3 + Vant  │   │ Vue3 + EP    │
│ (Capacitor)  │   │              │
└──────┬───────┘   └──────┬───────┘
       │ HTTPS            │
       └────────┬─────────┘
                ▼
        ┌──────────────┐
        │  NestJS API  │
        │  mock 数据源 │
        └──────┬───────┘
               ▼
        ┌──────────────┐
        │ SQLite/JSON  │
        └──────────────┘
```

## 技术决策

- 移动端：Vue 3 + Vite + Vant + Capacitor，H5 打 APK 侧载，不上应用市场。
- 网页端：Vue 3 + Element Plus，常规部署。
- 后端：NestJS + SQLite（或 JSON 文件），MVP 用内存/文件 mock 数据源，接口与最终形态一致。
- 共享：packages/shared 放前后端共用类型与常量。

## 数据模型

- Class：id, name, grade, subject, teacherId
- Course：id, classId, title, date, status
- RecordingChunk：id, courseId, seq, startSec, endSec, path, uploaded
- Mark：id, courseId, timestampSec, chunkId, studentId
- Question：id, markId, studentId, text, createdAt
- Answer：id, questionId, conclusion, reasoning, pitfall, citations[]

内置测试班级：初二（3）班-数学、高一（1）班-物理、初三（2）班-化学；内置 1 份示例课程转写。

## API 设计

- GET /api/classes
- GET /api/courses?classId=
- GET /api/courses/:id
- POST /api/courses/:id/chunks
- GET /api/courses/:id/chunks
- POST /api/courses/:id/marks
- GET /api/courses/:id/marks
- POST /api/marks/:id/questions
- GET /api/marks/:id/questions
- POST /api/questions/:id/answers

## Mock 策略

- 班级、课程、转写文本写死 SQLite/JSON。
- 答疑接口接 mock 器，按关键词返回预置三层回答。
- 录音分片先落本地磁盘，后续切对象存储时接口路径不变。

## 非功能

- 弱网：分片失败重试 2 次，断网暂存 IndexedDB，恢复补传。
- 合规：录制前明示授权；音频默认保留 30 天后自动清理；师生可查看/删除本人相关内容。
- 性能：移动端首屏 < 2 秒；答疑接口 < 15 秒。

## 风险

- 平台 agent 修复进度不可控，需接口先定好，切换只改 URL 与鉴权。
- 全程录音合规需校方确认，MVP 先只在测试班级小范围使用。
- Capacitor 打包 Android 依赖本机 Android SDK，若无则先用浏览器调试模式演示。

## 测试策略

- 单元：标记创建、三层回答解析、mock 数据读写。
- 集成：录制 → 标记 → 提问 → 回答的端到端。
- 验收：三层结构完整率、出处覆盖率、弱网分片补齐率。
