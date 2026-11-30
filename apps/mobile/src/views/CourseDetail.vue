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

    <div v-if="!error" class="modules">
      <div class="modules-head">
        <span class="modules-title">课程模块（分组）</span>
        <span class="modules-count">{{ groups.length }} 个</span>
      </div>
      <div class="modules-input">
        <van-field v-model="newGroupName" placeholder="新建分组名称，如「递归出口」" />
        <van-button size="small" type="primary" @click="createGroup">新建</van-button>
      </div>
      <div v-for="g in groups" :key="g.id" class="module-row" @click="openGroup(g)">
        <span class="module-name">{{ g.name }}</span>
        <span class="module-count">{{ g.clipIds.length }}/{{ CLIP_GROUP_MAX_CLIPS }}</span>
        <span class="module-open">›</span>
      </div>
      <van-empty v-if="!groups.length" description="还没有分组，可在这里新建模块" />
    </div>

    <div v-if="!error" class="timeline">
      <div v-for="m in marks" :key="m.id" class="node">
        <div class="dot" />
        <div class="body">
          <div class="time">⏱ {{ fmt(m.timestampSec) }}</div>
          <div class="marks-actions">
            <van-button size="mini" type="primary" @click="goClip(m)">片段与识别</van-button>
            <van-button size="mini" @click="goQa(m.id)">答疑</van-button>
            <van-button size="mini" type="danger" plain @click="removeMark(m)">删除</van-button>
          </div>
        </div>
      </div>
      <van-empty v-if="!marks.length" description="本节课还没有标记" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { showConfirmDialog, showToast } from 'vant';
import {
  CLIP_GROUP_MAX_CLIPS,
  CLIP_GROUP_NAME_MAX,
  ClipGroup,
  Course,
  Mark,
  normalizeClipGroupName,
} from '@cqa/shared';
import { api, currentStudentId } from '../api/client';

const route = useRoute();
const router = useRouter();
const course = ref<Course | null>(null);
const marks = ref<Mark[]>([]);
const groups = ref<ClipGroup[]>([]);
const newGroupName = ref('');

function fmt(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
}

function goQa(markId: string): void {
  router.push('/qa/' + markId);
}

function goClip(mark: Mark): void {
  router.push(`/clip/${String(route.params.id)}/${mark.id}`);
}

function openGroup(group: ClipGroup): void {
  router.push(`/group/${String(route.params.id)}/${group.id}`);
}

async function createGroup(): Promise<void> {
  const name = normalizeClipGroupName(newGroupName.value);
  if (!name) {
    showToast(`请填写分组名称（不超过 ${CLIP_GROUP_NAME_MAX} 个字）`);
    return;
  }
  try {
    const created = await api.createClipGroup({
      courseId: String(route.params.id),
      studentId: currentStudentId(),
      name,
    });
    groups.value = [...groups.value, created];
    newGroupName.value = '';
    showToast('已创建分组');
  } catch (e) {
    showToast('创建失败：' + (e as Error).message);
  }
}

async function removeMark(mark: Mark): Promise<void> {
  try {
    await showConfirmDialog({
      title: '删除标记',
      message: '该标记下的片段、识别文本与问答都会一并移除，确定删除吗？',
    });
  } catch {
    return;
  }

  try {
    await api.deleteMark(mark.id, currentStudentId());
    marks.value = marks.value.filter((m) => m.id !== mark.id);
    showToast('已删除');
  } catch (e) {
    showToast('删除失败：' + (e as Error).message);
  }
}

const error = ref('');

async function load(): Promise<void> {
  const id = String(route.params.id);
  error.value = '';
  try {
    const [detail, markList] = await Promise.all([api.getCourse(id), api.getMarks(id)]);
    course.value = detail;
    marks.value = markList;
    groups.value = await api.getClipGroups(id);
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
.marks-actions {
  display: flex;
  gap: var(--cqa-space-sm);
  margin-top: var(--cqa-space-sm);
}
.modules {
  margin: var(--cqa-space-md) var(--cqa-space-md) 0;
  padding: var(--cqa-space-md);
  background: #fff;
  border-radius: var(--cqa-radius-lg);
}
.modules-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.modules-title {
  font-weight: 600;
}
.modules-count {
  color: #969799;
  font-size: var(--cqa-font-note);
}
.modules-input {
  display: flex;
  align-items: center;
  gap: var(--cqa-space-xs);
  margin-top: var(--cqa-space-xs);
}
.module-row {
  display: flex;
  align-items: center;
  gap: var(--cqa-space-sm);
  padding: var(--cqa-space-sm) 0;
  border-bottom: 1px solid #f2f3f5;
}
.module-name {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.module-count {
  color: #969799;
  font-size: var(--cqa-font-note);
}
.module-open {
  color: #c8c9cc;
  font-size: 18px;
  line-height: 1;
}
</style>
