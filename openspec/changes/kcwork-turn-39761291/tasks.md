# Tasks

## 0. 准备
- [x] 记录改造前基线：浏览器端录音、首页列表、答疑页的可复现行为
- [ ] 确认演示用后端地址来源（局域网 IP 或固定域名）

## 1. 视口与安全区
- [x] `apps/mobile/index.html` 视口增加 `viewport-fit=cover`
- [x] 新增安全区与设计变量样式（`--cqa-safe-top` / `--cqa-safe-bottom`）
- [x] 顶部导航按安全区留白，覆盖首页、课程详情、答疑、我的
- [x] 底部标签栏、答疑输入条、录制操作区按安全区留白
- [ ] 校验安全区为 0 的机型不出现额外空白（真机复核）

## 2. 录音权限
- [x] `apps/mobile/android/app/src/main/AndroidManifest.xml` 声明录音权限
- [x] 补声明 `MODIFY_AUDIO_SETTINGS`（WebView 录音请求要求与 `RECORD_AUDIO` 同时具备）
- [x] `useRecorder` 区分「环境不支持」与「授权被拒」的错误语义
- [x] 录制页在授权被拒时给出提示与重试引导，不静默失败
- [x] 确认浏览器端录音流程不变（调用路径未改，开发服务与构建均正常）
- [x] 真机实测：系统授权后录音正常开始，计时递增并产生分片

## 3. 接口寻址
- [x] `src/api/client.ts` 支持构建期基地址，未配置时回退相对 `/api`
- [x] 补充环境变量类型声明与示例配置
- [x] 首页与课程详情在请求失败时展示失败状态与重试入口
- [x] 用配置了基地址的构建产物验证真机能取到数据（vivo V2463A，首页渲染出课程与班级）

## 4. 排版自适应
- [x] 抽出间距、圆角、字号设计变量
- [x] 替换 `App.vue`、`Qa.vue`、`Record.vue` 中的硬编码像素补偿
- [ ] 360dp 与 420dp 宽度回归，确认无溢出与横向滚动（真机复核）

## 5. 验证
- [x] 浏览器回归：学生端页面与现有单元测试（17 项通过，生产构建通过）
- [x] 真机数据加载：装包后首页渲染出「我的课程 1 门 / 二次函数入门 / 初二（3）班 · 数学」
- [ ] 真机人工确认：顶部与底部安全区避让、420dp 排版（录音授权与录音链路已实测通过）
- [x] 记录验证证据：机型（vivo V2463A / Android 16 / API 36 / 1080×2376 @480dpi）、logcat 记录与页面渲染文本

## 6. 真机网络策略
- [x] 定位阻断原因：页面源为 `https://localhost`，请求局域网 HTTP 后端被判为 mixed content 阻断
- [x] 放行混合内容（`android.allowMixedContent`）与 cleartext（清单 `android:usesCleartextTraffic="true"`）
- [x] 重打包、安装并复验：混合内容由 blocked 降为 warning，接口请求完成且首页取到数据
- [x] 演示期寻址改为多候选地址并实测：客户端按逗号分隔的顺序尝试、网络层失败自动回退；USB 反代 `localhost:3100` 生效，真机课程详情页取到数据
- [x] 系统返回手势在 WebView 历史里回退（`MainActivity` 注册 `OnBackPressedCallback`，兼容 targetSdk 36 的预测性返回），子页面不再一滑就退出应用
- [ ] 正式发布改为 HTTPS 基地址，并移除上述两项放行
