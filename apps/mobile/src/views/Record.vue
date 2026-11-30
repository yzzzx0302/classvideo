<template>
  <div>
    <van-nav-bar title="课堂录制" />
    <div class="panel">
      <div class="timer">{{ formatted }}</div>
      <div class="meta">课程：{{ course?.title || '加载中…' }}</div>
      <div class="meta">分片：已同步 {{ upload.synced }} · 待上传 {{ upload.pending }} · 失败 {{ upload.failed }}</div>
      <van-progress v-if="recording" :percentage="progress" />
    </div>

    <div class="actions">
      <van-button v-if="!recording" type="primary" block :disabled="!course" @click="onStart"> 开始录制 </van-button>
      <template v-else>
        <van-button v-if="!paused" type="warning" block @click="pause">暂停</van-button>
        <van-button v-else type="primary" block @click="resume">继续</van-button>
      </template>
      <van-button type="success" block style="margin-top: var(--cqa-space-md)" :disabled="!recording" @click="onMark">
        标记疑问（{{ formatted }}）
      </van-button>
      <van-button v-if="recording" type="danger" block style="margin-top: var(--cqa-space-md)" @click="onStop">
        结束录制
      </van-button>
    </div>

    <van-cell-group inset style="margin-top: var(--cqa-space-lg)">
      <van-cell title="本次标记" :value="marks.length + ' 个'" />
      <van-cell v-for="m in marks" :key="m.id" :title="'⏱ ' + fmt(m.timestampSec)" is-link @click="goQa(m.id)" />
    </van-cell-group>
    <van-empty v-if="!marks.length" description="还没有标记，听到不懂的地方点上面的按钮" />
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { showDialog, showToast } from 'vant';
import { Course, Mark } from '@cqa/shared';
import { api, currentStudentId } from '../api/client';
import { classifyRecorderError, useRecorder } from '../composables/useRecorder';
import { createUploadQueue, UploadQueueState } from '../composables/uploadQueue';

const router = useRouter();
const course = ref<Course | null>(null);
const marks = ref<Mark[]>([]);

const upload = ref<UploadQueueState>({ pending: 0, synced: 0, failed: 0 });

const uploadQueue = createUploadQueue(
  (payload) => {
    if (!course.value) throw new Error('course not ready');
    return api.uploadChunk(course.value.id, payload);
  },
  {
    baseDelayMs: 1000,
    onStateChange: (state) => {
      upload.value = state;
    },
  },
);

const { recording, paused, elapsed, supported, start, pause, resume, stop } = useRecorder({
  chunkSeconds: 30,
  onChunk: (blob, seq, startSec, endSec) => {
    uploadQueue.enqueue({ seq, startSec, endSec, blob });
  },
});

const formatted = computed(() => fmt(elapsed.value));
const progress = computed(() => Math.round(((elapsed.value % 30) / 30) * 100));

function fmt(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
}

async function onStart(): Promise<void> {
  try {
    await start();
    showToast('开始录制');
  } catch (e) {
    const error = classifyRecorderError(e);
    if (error.kind === 'permission-denied') {
      showDialog({ title: '需要麦克风权限', message: error.message });
      return;
    }
    showToast(error.message);
  }
}

async function onMark(): Promise<void> {
  if (!course.value) return;
  const mark = await api.createMark(course.value.id, {
    studentId: currentStudentId(),
    timestampSec: elapsed.value,
  });
  marks.value = [mark, ...marks.value];
  showToast('已标记 ' + fmt(mark.timestampSec));
}

function onStop(): void {
  stop();
  showToast('录制已结束');
}

function goQa(markId: string): void {
  router.push('/qa/' + markId);
}

function handleOnline(): void {
  uploadQueue.flush();
}

onMounted(async () => {
  if (!supported.value) {
    showToast('当前环境不支持录音，请使用支持录音的浏览器或真机 App');
  }
  window.addEventListener('online', handleOnline);
  try {
    const list = await api.getCourses();
    course.value = list[0] ?? null;
  } catch (e) {
    showToast('加载课程失败：' + (e as Error).message);
  }
});

onUnmounted(() => {
  window.removeEventListener('online', handleOnline);
});
</script>

<style scoped>
.panel {
  background: #fff;
  margin: var(--cqa-space-md);
  padding: var(--cqa-space-lg);
  border-radius: var(--cqa-radius-lg);
  text-align: center;
}
.timer {
  font-size: var(--cqa-timer-size);
  font-weight: 600;
  color: #1989fa;
  font-variant-numeric: tabular-nums;
}
.meta {
  color: #969799;
  font-size: var(--cqa-font-note);
  margin-top: var(--cqa-space-xs);
}
.actions {
  padding: 0 var(--cqa-space-md);
}
</style>
