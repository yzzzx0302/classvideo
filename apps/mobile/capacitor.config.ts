import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.example.classvideo',
  appName: 'ClassVideo',
  webDir: 'dist',
  // 本地演示用：WebView 页面源是 https://localhost，而演示后端走局域网 HTTP，
  // 不放行会被混合内容策略直接阻断。正式发布应改为 HTTPS 后端并移除此项。
  android: {
    allowMixedContent: true,
  },
};

export default config;
