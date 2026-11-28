<template>
  <div>
    <h2>课程管理</h2>
    <el-select v-model="classId" placeholder="选择班级" style="width: 220px" @change="loadCourses">
      <el-option v-for="c in classes" :key="c.id" :label="c.name + ' · ' + c.subject" :value="c.id" />
    </el-select>

    <el-table :data="courses" stripe style="margin-top: 16px">
      <el-table-column prop="title" label="课程" />
      <el-table-column prop="date" label="日期" width="140" />
      <el-table-column prop="status" label="状态" width="120" />
      <el-table-column label="操作" width="140">
        <template #default="{ row }">
          <el-button size="small" @click="view(row)">查看转写</el-button>
        </template>
      </el-table-column>
    </el-table>

    <el-dialog v-model="dialog" title="课堂转写" width="640px">
      <p class="transcript">{{ detail?.transcript || '暂无转写' }}</p>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { ClassRoom, Course } from '@cqa/shared';
import { adminApi } from '../api/client';

const classes = ref<ClassRoom[]>([]);
const courses = ref<Course[]>([]);
const classId = ref('');
const dialog = ref(false);
const detail = ref<Course | null>(null);

async function loadCourses(): Promise<void> {
  courses.value = await adminApi.getCourses(classId.value || undefined);
}

async function view(row: Course): Promise<void> {
  detail.value = await adminApi.getCourse(row.id);
  dialog.value = true;
}

onMounted(async () => {
  classes.value = await adminApi.getClasses();
  if (classes.value.length) {
    classId.value = classes.value[0].id;
    await loadCourses();
  }
});
</script>

<style scoped>
.transcript {
  line-height: 1.8;
  color: #303133;
}
</style>
