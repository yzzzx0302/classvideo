<template>
  <div>
    <van-nav-bar title="分组（模块）" left-arrow @click-left="router.back()" />

    <div v-if="group" class="panel">
      <div class="row">
        <span class="label">分组名称</span>
        <span class="value">{{ clips.length }}/{{ CLIP_GROUP_MAX_CLIPS }} 个片段</span>
      </div>
      <div class="row-inputs">
        <van-field v-model="name" placeholder="分组名称" />
        <van-button size="small" type="primary" :disabled="!dirty" @click="rename">保存</van-button>
      </div>
      <div class="hint">删除分组不会删除组内片段。</div>
      <van-button size="small" type="danger" plain @click="removeGroup">删除分组</van-button>
    </div>

    <div v-if="group" class="panel">
      <div class="row">
        <span class="label">组内片段</span>
        <span class="value">{{ clips.length }} 段</span>
      </div>
      <div v-for="item in clips" :key="item.id" class="clip-row">
        <div class="clip-main">
          <div class="clip-range">{{ clipListLabel(item) }}</div>
          <div class="clip-text">{{ clipExcerpt(item.editedText ?? item.text) }}</div>
        </div>
        <van-button size="mini" type="danger" plain @click.stop="removeClip(item)">移出</van-button>
      </div>
      <van-empty v-if="!clips.length" description="还没有片段，从下面加进来" />
    </div>

    <div v-if="group" class="panel">
      <div class="row">
        <span class="label">可加入的片段</span>
        <span class="value">{{ candidates.length }} 段</span>
      </div>
      <div class="hint">来自本课程其它标记的已识别片段；一个分组最多 {{ CLIP_GROUP_MAX_CLIPS }} 个。</div>
      <div v-for="item in candidates" :key="item.id" class="clip-row">
        <div class="clip-main">
          <div class="clip-range">{{ clipListLabel(item) }}</div>
          <div class="clip-text">{{ clipExcerpt(item.editedText ?? item.text) }}</div>
        </div>
        <van-button size="mini" :disabled="clips.length >= CLIP_GROUP_MAX_CLIPS" @click.stop="addClip(item)">
          加入
        </van-button>
      </div>
      <van-empty v-if="!candidates.length" description="没有其它可用片段" />
    </div>

    <div v-if="group" class="panel">
      <div class="row">
        <span class="label">在这个分组里提问</span>
      </div>
      <van-field v-model="question" placeholder="输入你的问题…" />
      <van-button type="primary" block :loading="asking" @click="ask">提问</van-button>
      <div class="hint">提问会带上组内所有片段的识别文本；未识别的片段不会被当作课堂原文。</div>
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
  Clip,
  ClipGroupDetail,
  Question,
  clipExcerpt,
  clipListLabel,
  groupCandidateClips,
  normalizeClipGroupName,
} from '@cqa/shared';
import { api, currentStudentId } from '../api/client';

const route = useRoute();
const router = useRouter();
const courseId = String(route.params.courseId);
const groupId = String(route.params.groupId);
const studentId = currentStudentId();

const detail = ref<ClipGroupDetail | null>(null);
const courseClips = ref<Clip[]>([]);
const name = ref('');
const question = ref('');
const answers = ref<{ question: Question; answer: Answer }[]>([]);
const asking = ref(false);

const group = computed(() => detail.value?.group ?? null);
const clips = computed(() => detail.value?.clips ?? []);
const candidates = computed(() => groupCandidateClips(courseClips.value, group.value?.clipIds ?? []));
const dirty = computed(() => (group.value?.name ?? '') !== name.value.trim());

async function load(): Promise<void> {
  try {
    detail.value = await api.getClipGroup(groupId);
    name.value = detail.value.group.name ?? '';
    courseClips.value = await api.getCourseClips(courseId);
  } catch (e) {
    showToast('加载失败：' + (e as Error).message);
  }
}

async function rename(): Promise<void> {
  const value = normalizeClipGroupName(name.value);
  if (!value) {
    showToast(`请填写分组名称（不超过 ${CLIP_GROUP_NAME_MAX} 个字）`);
    return;
  }
  try {
    await api.renameClipGroup(groupId, value);
    await load();
    showToast('已重命名');
  } catch (e) {
    showToast('重命名失败：' + (e as Error).message);
  }
}

async function removeGroup(): Promise<void> {
  try {
    await showConfirmDialog({ title: '删除分组', message: '删除分组？组内片段会保留。' });
  } catch {
    return;
  }
  try {
    const result = await api.deleteClipGroup(groupId);
    showToast(result.deleted ? '已删除分组' : '分组已不存在');
    router.replace(`/course/${courseId}`);
  } catch (e) {
    showToast('删除失败：' + (e as Error).message);
  }
}

async function addClip(item: Clip): Promise<void> {
  try {
    detail.value = await api.addClipToGroup(groupId, item.id);
    showToast('已加入分组');
  } catch (e) {
    showToast('加入失败：' + (e as Error).message);
  }
}

async function removeClip(item: Clip): Promise<void> {
  try {
    detail.value = await api.removeClipFromGroup(groupId, item.id);
    showToast('已移出分组');
  } catch (e) {
    showToast('移出失败：' + (e as Error).message);
  }
}

async function ask(): Promise<void> {
  const value = question.value.trim();
  if (!value) {
    showToast('先输入问题');
    return;
  }
  asking.value = true;
  try {
    const res = await api.askClipGroup(groupId, { text: value, studentId });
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
.row-inputs {
  display: flex;
  align-items: center;
  gap: var(--cqa-space-xs);
}
.clip-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--cqa-space-sm);
  padding: var(--cqa-space-sm) 0;
  border-bottom: 1px solid #f2f3f5;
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
.answers {
  padding: 0 var(--cqa-space-md) var(--cqa-space-lg);
}
.answer {
  background: #fff;
  border-radius: var(--cqa-radius-lg);
  padding: var(--cqa-space-md);
  margin-top: var(--cqa-space-md);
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
