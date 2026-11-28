<template>
  <div>
    <van-nav-bar title="我的" />
    <van-empty v-if="error" :description="error">
      <van-button type="primary" size="small" @click="load">重试</van-button>
    </van-empty>
    <van-cell-group v-if="!error" inset style="margin-top: var(--cqa-space-md)">
      <van-cell title="学号" :value="studentId" />
      <van-cell title="我的课程" :value="courses.length + ' 门'" />
    </van-cell-group>
    <van-cell-group v-if="!error" inset style="margin-top: var(--cqa-space-md)">
      <van-cell
        v-for="c in courses"
        :key="c.id"
        :title="c.title"
        :label="c.date"
        is-link
        @click="router.push('/course/' + c.id)"
      />
    </van-cell-group>
    <p class="note">录音默认保留 30 天，可在课程页删除本人内容。</p>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { Course } from '@cqa/shared';
import { api, currentStudentId } from '../api/client';

const router = useRouter();
const courses = ref<Course[]>([]);
const studentId = ref(currentStudentId());

const error = ref('');

async function load(): Promise<void> {
  error.value = '';
  try {
    courses.value = await api.getCourses();
  } catch (e) {
    error.value = '加载失败，请检查网络或后台地址：' + (e as Error).message;
  }
}

onMounted(load);
</script>

<style scoped>
.note {
  color: #969799;
  font-size: var(--cqa-font-note);
  padding: var(--cqa-space-lg);
}
</style>
