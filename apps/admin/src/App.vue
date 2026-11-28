<template>
  <el-container style="height: 100vh">
    <el-aside width="200px" style="background: #fff">
      <div class="brand">课间智录 · 管理端</div>
      <el-menu :default-active="active" @select="onSelect">
        <el-menu-item index="classes">班级管理</el-menu-item>
        <el-menu-item index="courses">课程管理</el-menu-item>
        <el-menu-item index="qa">答疑查看</el-menu-item>
      </el-menu>
    </el-aside>
    <el-main>
      <component :is="views[active]" />
    </el-main>
  </el-container>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import Classes from './views/Classes.vue';
import Courses from './views/Courses.vue';
import QaReview from './views/QaReview.vue';

const views: Record<string, unknown> = { classes: Classes, courses: Courses, qa: QaReview };
const active = ref('classes');

function onSelect(index: string): void {
  active.value = index;
}
</script>

<style>
body {
  margin: 0;
  background: #f5f7fa;
}
.brand {
  padding: 16px;
  font-weight: 600;
  border-bottom: 1px solid #ebeef5;
}
</style>
