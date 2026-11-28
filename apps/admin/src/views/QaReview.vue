<template>
  <div>
    <h2>答疑查看</h2>
    <el-select v-model="courseId" placeholder="选择课程" style="width: 260px" @change="load">
      <el-option v-for="c in courses" :key="c.id" :label="c.title" :value="c.id" />
    </el-select>

    <el-empty v-if="!qa.length" description="该课程暂无学生提问" />
    <div v-for="group in qa" :key="group.mark.id" class="group">
      <div class="mark">⏱ 标记点 {{ fmt(group.mark.timestampSec) }}（学生 {{ group.mark.studentId }}）</div>
      <div v-for="t in group.threads" :key="t.question.id" class="thread">
        <div class="q">Q：{{ t.question.text }}</div>
        <div v-for="a in t.answers" :key="a.id" class="a">
          <div><b>结论：</b>{{ a.conclusion }}</div>
          <div><b>依据：</b>{{ a.reasoning }}</div>
          <div><b>易错点：</b>{{ a.pitfall }}</div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { Course } from '@cqa/shared';
import { adminApi, CourseQa } from '../api/client';

const courses = ref<Course[]>([]);
const courseId = ref('');
const qa = ref<CourseQa[]>([]);

function fmt(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
}

async function load(): Promise<void> {
  qa.value = await adminApi.getCourseQa(courseId.value);
}

onMounted(async () => {
  courses.value = await adminApi.getCourses();
  if (courses.value.length) {
    courseId.value = courses.value[0].id;
    await load();
  }
});
</script>

<style scoped>
.group {
  background: #fff;
  border-radius: 8px;
  padding: 12px 16px;
  margin-top: 16px;
}
.mark {
  font-weight: 600;
  margin-bottom: 8px;
}
.thread {
  border-top: 1px dashed #ebeef5;
  padding-top: 8px;
  margin-top: 8px;
}
.q {
  margin-bottom: 6px;
}
.a div {
  line-height: 1.7;
}
</style>
