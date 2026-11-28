<template>
  <div>
    <van-nav-bar title="课间智录" />
    <van-empty v-if="error" :description="error">
      <van-button type="primary" size="small" @click="load">重试</van-button>
    </van-empty>
    <van-cell-group v-if="!error" inset style="margin-top: var(--cqa-space-md)">
      <van-cell title="我的课程" :value="courses.length + ' 门'" />
    </van-cell-group>
    <van-cell-group v-if="!error" inset style="margin-top: var(--cqa-space-md)">
      <van-cell
        v-for="c in courses"
        :key="c.id"
        :title="c.title"
        :label="classLabel(c.classId) + ' · ' + c.date"
        is-link
        @click="open(c)"
      />
    </van-cell-group>
    <van-empty v-if="!error && !courses.length" description="暂无课程" />
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { ClassRoom, Course } from '@cqa/shared';
import { api } from '../api/client';

const router = useRouter();
const courses = ref<Course[]>([]);
const classes = ref<ClassRoom[]>([]);

function classLabel(id: string): string {
  const c = classes.value.find((x) => x.id === id);
  return c ? c.name + ' · ' + c.subject : id;
}

function open(c: Course): void {
  router.push('/course/' + c.id);
}

const error = ref('');

async function load(): Promise<void> {
  error.value = '';
  try {
    const [classList, courseList] = await Promise.all([api.getClasses(), api.getCourses()]);
    classes.value = classList;
    courses.value = courseList;
  } catch (e) {
    error.value = '加载失败，请检查网络或后台地址：' + (e as Error).message;
  }
}

onMounted(load);
</script>
