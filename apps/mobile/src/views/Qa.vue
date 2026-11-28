<template>
  <div>
    <van-nav-bar title="答疑" left-arrow @click-left="router.back()" />

    <van-empty v-if="error" :description="error">
      <van-button type="primary" size="small" @click="load">重试</van-button>
    </van-empty>

    <div v-if="!error" class="list">
      <div v-for="item in items" :key="item.question.id" class="qa">
        <div class="q">Q：{{ item.question.text }}</div>
        <div v-for="a in item.answers" :key="a.id" class="a">
          <div class="layer"><span class="tag tag-1">结论</span>{{ a.conclusion }}</div>
          <div class="layer"><span class="tag tag-2">依据</span>{{ a.reasoning }}</div>
          <div class="layer"><span class="tag tag-3">易错点</span>{{ a.pitfall }}</div>
          <div v-if="a.citations.length" class="cite">出处：{{ a.citations.map((c) => c.title).join('；') }}</div>
        </div>
      </div>
      <van-empty v-if="!items.length" description="还没有提问，输入你的疑问试试" />
    </div>

    <div class="input-bar">
      <van-field v-model="text" placeholder="输入你的疑问…" />
      <van-button type="primary" size="small" :loading="loading" @click="submit">提问</van-button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { showToast } from 'vant';
import { QuestionWithAnswers } from '@cqa/shared';
import { api, currentStudentId } from '../api/client';

const route = useRoute();
const router = useRouter();
const text = ref('');
const loading = ref(false);
const items = ref<QuestionWithAnswers[]>([]);
const error = ref('');

async function load(): Promise<void> {
  error.value = '';
  try {
    items.value = await api.getQuestions(String(route.params.markId));
  } catch (e) {
    error.value = '加载失败，请检查网络或后台地址：' + (e as Error).message;
  }
}

async function submit(): Promise<void> {
  const value = text.value.trim();
  if (!value) {
    showToast('先输入问题');
    return;
  }
  loading.value = true;
  try {
    const res = await api.ask(String(route.params.markId), {
      studentId: currentStudentId(),
      text: value,
    });
    items.value = [...items.value, { question: res.question, answers: [res.answer] }];
    text.value = '';
  } catch (e) {
    showToast('提问失败：' + (e as Error).message);
  } finally {
    loading.value = false;
  }
}

onMounted(load);
</script>

<style scoped>
.list {
  padding: var(--cqa-space-md);
  padding-bottom: calc(var(--cqa-tabbar-height) + var(--cqa-safe-bottom) + var(--cqa-space-lg));
}
.qa {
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
.input-bar {
  position: fixed;
  left: 0;
  right: 0;
  bottom: calc(var(--cqa-tabbar-height) + var(--cqa-safe-bottom));
  display: flex;
  align-items: center;
  gap: var(--cqa-space-sm);
  background: #fff;
  padding: var(--cqa-space-sm) var(--cqa-space-md);
  border-top: 1px solid #ebedf0;
}
</style>
