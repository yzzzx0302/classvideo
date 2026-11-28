<template>
  <div>
    <van-nav-bar title="课程详情" left-arrow @click-left="router.back()" />
    <van-cell-group inset style="margin-top: 12px">
      <van-cell title="课程" :value="course?.title || ''" />
      <van-cell title="日期" :value="course?.date || ''" />
      <van-cell title="标记数" :value="marks.length + ' 个'" />
    </van-cell-group>

    <div class="timeline">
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

onMounted(async () => {
  const id = String(route.params.id);
  course.value = await api.getCourse(id);
  marks.value = await api.getMarks(id);
});
</script>

<style scoped>
.timeline {
  padding: 8px 16px;
}
.node {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  padding: 12px 0;
}
.dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: #1989fa;
  margin-top: 6px;
}
.body {
  background: #fff;
  flex: 1;
  border-radius: 10px;
  padding: 10px 12px;
}
.time {
  font-weight: 600;
}
.hint {
  color: #969799;
  font-size: 12px;
  margin-top: 4px;
}
</style>
