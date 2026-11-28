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
  padding-bottom: 50px;
}
</style>
