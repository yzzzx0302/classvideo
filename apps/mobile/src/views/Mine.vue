<template>
  <div>
    <van-nav-bar title="我的" />
    <van-cell-group inset style="margin-top: 12px">
      <van-cell title="学号" :value="studentId" />
      <van-cell title="我的课程" :value="courses.length + ' 门'" />
    </van-cell-group>
    <van-cell-group inset style="margin-top: 12px">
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

onMounted(async () => {
  courses.value = await api.getCourses();
});
</script>

<style scoped>
.note {
  color: #969799;
  font-size: 12px;
  padding: 16px;
}
</style>
