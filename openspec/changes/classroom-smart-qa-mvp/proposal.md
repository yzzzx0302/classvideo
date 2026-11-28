# Proposal

## Why

课堂上学生常遇到「这句没听懂但来不及问」的问题，课后旧疑问也容易被遗忘。本变更实现「课间智录」MVP：上课时全程录音，学生一键标记疑问时间点，课间针对标记直接提问，获得带「结论 / 依据 / 易错点」三层结构的答疑。

## What Changes

- 新增学生移动端：课堂录制、一键标记、标记列表、答疑对话、答疑历史。
- 新增网页管理端：班级管理、课程与录音管理、答疑查看。
- 新增后端服务：课程、录音分片、标记、问答的读写接口。
- 后端数据源先用 mock 实现，接口形态与最终 agent 对齐，可无缝切换。
- 内置 3 个测试班级与 1 份示例课程转写。

## Capabilities

### New Capabilities

- `course-recording`：课堂全程录音分片上传、一键标记时间点、标记列表查看、弱网续传。
- `question-answering`：基于标记点与课堂片段的答疑对话，输出「结论 / 依据 / 易错点」三层结构并标注出处，保存答疑历史。
- `class-admin`：班级与学生管理、课程与录音管理、按课程/标记点查看学生问答。

### Modified Capabilities

（无）

## Impact

- 新增代码：移动端（Vue3 + Capacitor）、网页端（Vue3 + Element Plus）、后端（NestJS + SQLite mock）。
- 新增接口：见 design.md 的 API 设计。
- 依赖：capacitor、vant、element-plus、nestjs、sqlite。
- 后续接入：平台 agent 修复后，答疑接口切换到真 agent，前端接口不变。
