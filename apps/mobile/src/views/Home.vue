<template>
  <div>
    <van-nav-bar title="课间智录" />
    <van-cell-group inset style="margin-top: 12px">
      <van-cell title="我的课程" :value="courses.length + ' 门'" />
    </van-cell-group>
    <van-cell-group inset style="margin-top: 12px">
      <van-cell
        v-for="c in courses"
        :key="c.id"
        :title="c.title"
        :label="classLabel(c.classId) + ' · ' + c.date"
        is-link
        @click="open(c)"
      />
    </van-cell-group>
    <van-empty v-if="!courses.length" description="暂无课程" />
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

onMounted(async () => {
  classes.value = await api.getClasses();
  courses.value = await api.getCourses();
});
</script>
