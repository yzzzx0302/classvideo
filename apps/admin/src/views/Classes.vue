<template>
  <div>
    <h2>班级管理</h2>
    <el-table :data="classes" stripe>
      <el-table-column type="expand">
        <template #default="{ row }">
          <el-table :data="studentsOf(row.id)" size="small">
            <el-table-column prop="id" label="学号" width="160" />
            <el-table-column prop="name" label="姓名" />
          </el-table>
        </template>
      </el-table-column>
      <el-table-column prop="name" label="班级" />
      <el-table-column prop="grade" label="年级" width="120" />
      <el-table-column prop="subject" label="学科" width="120" />
      <el-table-column prop="teacherId" label="教师" width="120" />
    </el-table>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { ClassRoom } from '@cqa/shared';
import { adminApi } from '../api/client';

const classes = ref<ClassRoom[]>([]);

function studentsOf(classId: string): { id: string; name: string }[] {
  return [1, 2, 3].map((n) => ({ id: classId + '-s' + n, name: '学生 ' + n }));
}

onMounted(async () => {
  classes.value = await adminApi.getClasses();
});
</script>
