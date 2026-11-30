<template>
  <div>
    <van-nav-bar title="片段与识别" left-arrow @click-left="router.back()" />

    <div class="panel">
      <div class="row">
        <span class="label">片段范围</span>
        <span class="value">{{ fmt(range[0]) }} – {{ fmt(range[1]) }}（{{ length }} 秒）</span>
      </div>
      <van-slider v-model="range" range :min="0" :max="maxSec > 0 ? maxSec : 30" :step="1" @change="onRangeChange" />
      <div class="range-inputs">
        <van-field v-model.number="startInput" type="digit" label="起点" label-width="34" @blur="applyInputs" />
        <span class="unit">秒</span>
        <van-field v-model.number="endInput" type="digit" label="终点" label-width="34" @blur="applyInputs" />
        <span class="unit">秒</span>
      </div>
      <div class="hint">拖动两端的手柄，两个手柄夹住的区间就是你要的片段；最短 {{ CLIP_MIN_LENGTH_SEC }} 秒。</div>
      <div class="hint">标记点 {{ fmt(markSec) }} · 已录制 {{ fmt(maxSec) }}</div>
      <van-button type="primary" block :loading="transcribing" @click="transcribe">
        {{ transcribing ? '识别中…' : '识别这段' }}
      </van-button>
    </div>

    <div v-if="clip" class="panel">
      <div class="row">
        <span class="label">识别状态</span>
        <van-tag :type="statusTag">{{ statusLabel }}</van-tag>
      </div>
      <div v-if="clip.error" class="error">{{ clip.error }}</div>
      <van-field v-model="text" type="textarea" rows="3" autosize placeholder="识别文本可编辑后再提问" />
      <div class="hint">
        来源 {{ clip.provider }} · 实际覆盖 {{ fmt(clip.actualStartSec) }} – {{ fmt(clip.actualEndSec) }}
      </div>
      <div class="row-buttons">
        <van-button size="small" @click="saveText">保存文本</van-button>
      </div>
    </div>

    <div v-if="clips.length" class="panel">
      <div class="row">
        <span class="label">这个标记下的片段</span>
        <span class="value">{{ clips.length }} 段</span>
      </div>
      <div class="hint">点一行可切到那段继续编辑；不需要的片段可以删除。</div>
      <div
        v-for="item in clips"
        :key="item.id"
        class="clip-row"
        :class="{ active: clip && item.id === clip.id }"
        @click="selectClip(item)"
      >
        <div class="clip-main">
          <div class="clip-range">{{ clipListLabel(item) }}</div>
          <div class="clip-text">{{ clipExcerpt(item.editedText ?? item.text) }}</div>
        </div>
        <van-button size="mini" type="danger" plain @click.stop="removeClip(item)">删除</van-button>
      </div>
    </div>

    <div class="panel">
      <div class="row">
        <span class="label">课程分组（模块）</span>
        <span class="value">{{ groups.length }} 个</span>
      </div>
      <div class="hint">分组是这门课里的一个模块，可自己命名；一个分组最多放 {{ CLIP_GROUP_MAX_CLIPS }} 个片段。</div>
      <div class="row-inputs">
        <van-field v-model="newGroupName" placeholder="新建分组名称，如「递归出口」" />
        <van-button size="small" type="primary" @click="createGroup">新建</van-button>
      </div>
      <div
        v-for="g in groups"
        :key="g.id"
        class="group-row"
        :class="{ active: g.id === activeGroupId }"
        @click="openGroup(g)"
      >
        <div class="group-name">
          {{ g.name }}<span class="group-count">{{ g.clipIds.length }}/{{ CLIP_GROUP_MAX_CLIPS }}</span>
        </div>
        <div class="group-actions">
          <van-button
            size="mini"
            :disabled="!clip || g.clipIds.length >= CLIP_GROUP_MAX_CLIPS"
            @click.stop="addToGroup(g)"
          >
            加入
          </van-button>
          <span class="group-open">›</span>
        </div>
      </div>
      <van-empty v-if="!groups.length" description="还没有分组，先新建一个" />
      <div class="hint">点分组可进入分组页编辑（改名、增删片段、提问）。</div>
      <van-field v-model="question" placeholder="针对选中分组提问…" />
      <van-button type="primary" block :loading="asking" :disabled="!activeGroupId" @click="ask">提问</van-button>
      <div class="hint">提问会带上分组内所有片段的识别文本；未识别的片段不会被当作课堂原文。</div>
    </div>

    <div class="answers">
      <div v-for="item in answers" :key="item.answer.id" class="answer">
        <div class="q">Q：{{ item.question.text }}</div>
        <div class="layer"><span class="tag tag-1">结论</span>{{ item.answer.conclusion }}</div>
        <div class="layer"><span class="tag tag-2">依据</span>{{ item.answer.reasoning }}</div>
        <div class="layer"><span class="tag tag-3">易错点</span>{{ item.answer.pitfall }}</div>
        <div v-if="item.answer.citations.length" class="cite">
          来源：{{ item.answer.citations.map((c) => c.title).join('；') }}
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { showConfirmDialog, showToast } from 'vant';
import {
  Answer,
  CLIP_GROUP_MAX_CLIPS,
  CLIP_GROUP_NAME_MAX,
  CLIP_MIN_LENGTH_SEC,
  Clip,
  ClipGroup,
  Question,
  clampClipWindow,
  clipExcerpt,
  clipListLabel,
  defaultClipWindow,
  normalizeClipGroupName,
} from '@cqa/shared';
import { api, currentStudentId } from '../api/client';

const route = useRoute();
const router = useRouter();
const courseId = String(route.params.courseId);
const markId = String(route.params.markId);
const studentId = currentStudentId();

const markSec = ref(0);
const maxSec = ref(0);
const range = ref<[number, number]>([0, 30]);
const startInput = ref(0);
const endInput = ref(30);
const clip = ref<Clip | null>(null);
const clips = ref<Clip[]>([]);
const text = ref('');
const groups = ref<ClipGroup[]>([]);
const activeGroupId = ref('');
const newGroupName = ref('');
const question = ref('');
const answers = ref<{ question: Question; answer: Answer }[]>([]);
const transcribing = ref(false);
const asking = ref(false);

const length = computed(() => Math.round(range.value[1] - range.value[0]));
const activeGroup = computed(() => groups.value.find((g) => g.id === activeGroupId.value) ?? null);
const statusLabel = computed(() => {
  switch (clip.value?.status) {
    case 'done':
      return '已识别';
    case 'placeholder':
      return '未识别';
    case 'failed':
      return '识别失败';
    default:
      return '识别中';
  }
});
const statusTag = computed(() => {
  if (clip.value?.status === 'done') return 'success';
  if (clip.value?.status === 'failed') return 'danger';
  return 'warning';
});

function fmt(sec: number): string {
  const s = Math.max(0, Math.round(sec));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

function onRangeChange(value: number | number[]): void {
  const [start, end] = Array.isArray(value) ? value : [0, Number(value)];
  const window = clampClipWindow(start, end, maxSec.value > 0 ? maxSec.value : end);
  range.value = [window.startSec, window.endSec];
  syncInputs();
  if (window.adjusted) {
    showToast(`已调整到可用范围：${fmt(window.startSec)} – ${fmt(window.endSec)}`);
  }
}

function syncInputs(): void {
  startInput.value = Math.round(range.value[0]);
  endInput.value = Math.round(range.value[1]);
}

function applyInputs(): void {
  const window = clampClipWindow(
    Number(startInput.value) || 0,
    Number(endInput.value) || 0,
    maxSec.value > 0 ? maxSec.value : 30,
  );
  range.value = [window.startSec, window.endSec];
  syncInputs();
  if (window.adjusted) {
    showToast(`已调整到可用范围：${fmt(window.startSec)} – ${fmt(window.endSec)}`);
  }
}

function selectClip(item: Clip): void {
  clip.value = item;
  text.value = item.editedText ?? item.text;
  range.value = [item.startSec, item.endSec];
  syncInputs();
}

async function refreshClips(selectId?: string): Promise<void> {
  clips.value = await api.getClipsByMark(markId);
  const target = selectId ? clips.value.find((c) => c.id === selectId) : clips.value[clips.value.length - 1];
  if (target) {
    selectClip(target);
  } else {
    clip.value = null;
    text.value = '';
  }
}

async function removeClip(item: Clip): Promise<void> {
  try {
    await showConfirmDialog({
      title: '删除片段',
      message: `删除 ${clipListLabel(item)} 这段片段及其识别文本？`,
    });
  } catch {
    return;
  }
  try {
    const result = await api.deleteClip(item.id);
    await refreshClips();
    showToast(result.deleted ? '已删除片段' : '片段已不存在');
  } catch (e) {
    showToast('删除失败：' + (e as Error).message);
  }
}

async function load(): Promise<void> {
  try {
    const [marks, chunks] = await Promise.all([api.getMarks(courseId), api.getChunks(courseId)]);
    markSec.value = marks.find((m) => m.id === markId)?.timestampSec ?? 0;
    maxSec.value = chunks.reduce((max, c) => Math.max(max, c.endSec), 0);
    const window = defaultClipWindow(markSec.value, maxSec.value);
    range.value = [window.startSec, window.endSec];
    syncInputs();

    groups.value = await api.getClipGroups(courseId);
    activeGroupId.value = groups.value[0]?.id ?? '';

    await refreshClips();
  } catch (e) {
    showToast('加载失败：' + (e as Error).message);
  }
}

async function transcribe(): Promise<void> {
  if (length.value < CLIP_MIN_LENGTH_SEC) {
    showToast(`片段最短 ${CLIP_MIN_LENGTH_SEC} 秒`);
    return;
  }
  transcribing.value = true;
  try {
    const result = await api.transcribeClip({
      courseId,
      markId,
      studentId,
      startSec: range.value[0],
      endSec: range.value[1],
    });
    clip.value = result;
    text.value = result.editedText ?? result.text;
    await refreshClips(result.id);
    if (result.status === 'placeholder') showToast('未配置识别服务，暂显示占位文本');
    if (result.status === 'failed') showToast('识别失败：' + (result.error ?? '未知原因'));
  } catch (e) {
    showToast('识别失败：' + (e as Error).message);
  } finally {
    transcribing.value = false;
  }
}

async function saveText(): Promise<void> {
  if (!clip.value) return;
  try {
    clip.value = await api.saveClipText(clip.value.id, text.value);
    clips.value = clips.value.map((c) => (c.id === clip.value?.id ? (clip.value as Clip) : c));
    showToast('已保存');
  } catch (e) {
    showToast('保存失败：' + (e as Error).message);
  }
}

function openGroup(target: ClipGroup): void {
  router.push(`/group/${courseId}/${target.id}`);
}

async function createGroup(): Promise<void> {
  const name = normalizeClipGroupName(newGroupName.value);
  if (!name) {
    showToast(`请填写分组名称（不超过 ${CLIP_GROUP_NAME_MAX} 个字）`);
    return;
  }
  try {
    const created = await api.createClipGroup({ courseId, studentId, name });
    groups.value = [...groups.value, created];
    activeGroupId.value = created.id;
    newGroupName.value = '';
    showToast('已创建分组');
  } catch (e) {
    showToast('创建失败：' + (e as Error).message);
  }
}

async function addToGroup(target: ClipGroup): Promise<void> {
  if (!clip.value) {
    showToast('请先识别一段音频');
    return;
  }
  try {
    const detail = await api.addClipToGroup(target.id, clip.value.id);
    groups.value = groups.value.map((g) => (g.id === detail.group.id ? detail.group : g));
    activeGroupId.value = detail.group.id;
    showToast(`已加入「${detail.group.name}」（${detail.group.clipIds.length}/${CLIP_GROUP_MAX_CLIPS}）`);
  } catch (e) {
    showToast('加入失败：' + (e as Error).message);
  }
}

async function ask(): Promise<void> {
  const value = question.value.trim();
  if (!value) {
    showToast('先输入问题');
    return;
  }
  const target = activeGroup.value;
  if (!target) {
    showToast('先选择或新建一个分组');
    return;
  }
  asking.value = true;
  try {
    if (clip.value && !target.clipIds.includes(clip.value.id) && target.clipIds.length < CLIP_GROUP_MAX_CLIPS) {
      const detail = await api.addClipToGroup(target.id, clip.value.id);
      groups.value = groups.value.map((g) => (g.id === detail.group.id ? detail.group : g));
    }
    const res = await api.askClipGroup(target.id, { text: value, studentId });
    answers.value = [{ question: res.question, answer: res.answer }, ...answers.value];
    question.value = '';
    if (res.recognizedCount === 0) showToast('分组内没有可用的识别文本');
  } catch (e) {
    showToast('提问失败：' + (e as Error).message);
  } finally {
    asking.value = false;
  }
}

onMounted(load);
</script>

<style scoped>
.panel {
  background: #fff;
  margin: var(--cqa-space-md);
  padding: var(--cqa-space-md);
  border-radius: var(--cqa-radius-lg);
}
.row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: var(--cqa-space-sm);
}
.label {
  font-weight: 600;
}
.value {
  color: #1989fa;
}
.hint {
  color: #969799;
  font-size: var(--cqa-font-note);
  margin: var(--cqa-space-xs) 0;
}
.error {
  color: #ee0a24;
  font-size: var(--cqa-font-note);
  margin-bottom: var(--cqa-space-xs);
}
.row-buttons {
  display: flex;
  gap: var(--cqa-space-sm);
  margin-top: var(--cqa-space-sm);
}
.range-inputs,
.row-inputs {
  display: flex;
  align-items: center;
  gap: var(--cqa-space-xs);
  margin-top: var(--cqa-space-xs);
}
.range-inputs :deep(.van-field),
.row-inputs :deep(.van-field) {
  padding: 4px 0;
}
.unit {
  color: #969799;
  font-size: var(--cqa-font-note);
}
.group-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--cqa-space-sm);
  padding: var(--cqa-space-sm) 0;
  border-bottom: 1px solid #f2f3f5;
}
.clip-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--cqa-space-sm);
  padding: var(--cqa-space-sm) 0;
  border-bottom: 1px solid #f2f3f5;
}
.clip-row.active {
  border-left: 3px solid #1989fa;
  padding-left: var(--cqa-space-sm);
}
.clip-main {
  min-width: 0;
}
.clip-range {
  font-weight: 600;
}
.clip-text {
  color: #969799;
  font-size: var(--cqa-font-note);
  margin-top: 2px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.group-row.active {
  border-left: 3px solid #1989fa;
  padding-left: var(--cqa-space-sm);
}
.group-name {
  font-weight: 600;
}
.group-actions {
  display: flex;
  align-items: center;
  gap: var(--cqa-space-xs);
  flex-shrink: 0;
}
.group-open {
  color: #c8c9cc;
  font-size: 18px;
  line-height: 1;
}
.group-count {
  color: #969799;
  font-weight: 400;
  font-size: var(--cqa-font-note);
  margin-left: var(--cqa-space-xs);
}
.panel :deep(.van-slider) {
  margin: 15px 5px;
}
.panel :deep(.van-slider__button-wrapper),
.panel :deep(.van-slider__button) {
  width: 26px;
  height: 26px;
}
.answers {
  padding: 0 var(--cqa-space-md);
  padding-bottom: calc(var(--cqa-tabbar-height) + var(--cqa-safe-bottom) + var(--cqa-space-lg));
}
.answer {
  background: #fff;
  border-radius: var(--cqa-radius-lg);
  padding: var(--cqa-space-md);
  margin-bottom: var(--cqa-space-md);
}
.q {
  font-weight: 600;
  margin-bottom: var(--cqa-space-sm);
}
.layer {
  margin: var(--cqa-space-sm) 0;
  line-height: 1.6;
  font-size: var(--cqa-font-body);
}
.tag {
  display: inline-block;
  font-size: var(--cqa-font-note);
  border-radius: 4px;
  padding: 1px 6px;
  margin-right: var(--cqa-space-xs);
  color: #fff;
}
.tag-1 {
  background: #1989fa;
}
.tag-2 {
  background: #07c160;
}
.tag-3 {
  background: #ff976a;
}
.cite {
  color: #969799;
  font-size: var(--cqa-font-note);
  margin-top: var(--cqa-space-xs);
}
</style>
