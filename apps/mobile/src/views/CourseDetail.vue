<template>
  <div>
    <van-nav-bar title="课程详情" left-arrow @click-left="router.back()" />
    <van-empty v-if="error" :description="error">
      <van-button type="primary" size="small" @click="load">重试</van-button>
    </van-empty>
    <van-cell-group v-if="!error" inset style="margin-top: var(--cqa-space-md)">
      <van-cell title="课程" :value="course?.title || ''" />
      <van-cell title="日期" :value="course?.date || ''" />
      <van-cell title="标记数" :value="marks.length + ' 个'" />
    </van-cell-group>

    <div v-if="!error" class="timeline">
      <div v-for="m in marks" :key="m.id" class="node" @click="goQa(m.id)">
        <div class="dot" />
        <div class="body">
          <div class="time">⏱ {{ fmt(m.timestampSec) }}</div>
          <div class="hint">点击进入答疑</div>
        </div>
      </div>
      <van-empty v-if="!marks.length" description="本节课还没有标记" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { Course, Mark } from '@cqa/shared';
import { api } from '../api/client';

const route = useRoute();
const router = useRouter();
const course = ref<Course | null>(null);
const marks = ref<Mark[]>([]);

function fmt(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
}

function goQa(markId: string): void {
  router.push('/qa/' + markId);
}

const error = ref('');

async function load(): Promise<void> {
  const id = String(route.params.id);
  error.value = '';
  try {
    const [detail, markList] = await Promise.all([api.getCourse(id), api.getMarks(id)]);
    course.value = detail;
    marks.value = markList;
  } catch (e) {
    error.value = '加载失败，请检查网络或后台地址：' + (e as Error).message;
  }
}

onMounted(load);
</script>

<style scoped>
.timeline {
  padding: var(--cqa-space-sm) var(--cqa-space-lg);
}
.node {
  display: flex;
  align-items: flex-start;
  gap: var(--cqa-space-md);
  padding: var(--cqa-space-md) 0;
}
.dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: #1989fa;
  margin-top: var(--cqa-space-xs);
}
.body {
  background: #fff;
  flex: 1;
  border-radius: var(--cqa-radius-md);
  padding: var(--cqa-space-sm) var(--cqa-space-md);
}
.time {
  font-weight: 600;
}
.hint {
  color: #969799;
  font-size: var(--cqa-font-note);
  margin-top: var(--cqa-space-xs);
}
</style>
