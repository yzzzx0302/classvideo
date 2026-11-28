<template>
  <router-view />
  <van-tabbar route>
    <van-tabbar-item to="/" icon="home-o">课程</van-tabbar-item>
    <van-tabbar-item to="/record" icon="records">录制</van-tabbar-item>
    <van-tabbar-item to="/mine" icon="user-o">我的</van-tabbar-item>
  </van-tabbar>
</template>

<script setup lang="ts"></script>

<style>
body {
  margin: 0;
  background: #f7f8fa;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
}
#app {
  padding-bottom: calc(var(--cqa-tabbar-height) + var(--cqa-safe-bottom));
}

/* 顶部导航：为状态栏留白，左右操作区仍保持在内容行内 */
.van-nav-bar {
  padding-top: var(--cqa-safe-top);
}
.van-nav-bar .van-nav-bar__left,
.van-nav-bar .van-nav-bar__right {
  top: var(--cqa-safe-top);
}

/* 底部标签栏：避让手势条 */
.van-tabbar {
  padding-bottom: var(--cqa-safe-bottom);
}
</style>
