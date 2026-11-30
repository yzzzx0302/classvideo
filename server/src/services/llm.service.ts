import { randomUUID } from 'crypto';
import { Answer, Citation, Question } from '@cqa/shared';
import { mockAnswer } from '../modules/answer.mock';

export interface ContextSegment {
  clipId: string;
  startSec: number;
  endSec: number;
  text: string;
  status: string;
  edited?: boolean;
}

export function llmConfig(env: NodeJS.ProcessEnv = process.env) {
  const baseUrl = (env.LLM_BASE_URL ?? '').trim().replace(/\/+$/, '');
  const apiKey = (env.LLM_API_KEY ?? '').trim();
  const model = (env.LLM_MODEL ?? '').trim();
  const timeoutSec = Number(env.LLM_TIMEOUT_SEC ?? 60) || 60;
  return { baseUrl, apiKey, model, timeoutSec, enabled: baseUrl.length > 0 && model.length > 0 };
}

export function usableSegments(segments: ContextSegment[]): ContextSegment[] {
  return sortSegments(segments).filter((s) => s.text.trim().length > 0 && (s.status === 'done' || s.edited === true));
}

export function segmentLabel(segment: ContextSegment): string {
  return `课堂片段 ${formatSec(segment.startSec)}-${formatSec(segment.endSec)}${segment.edited ? '（人工补录）' : ''}`;
}

export function sortSegments(segments: ContextSegment[]): ContextSegment[] {
  return [...segments].sort((a, b) => a.startSec - b.startSec);
}

export function formatSec(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function segmentsToContext(segments: ContextSegment[]): string {
  return usableSegments(segments)
    .map((s) => `[${formatSec(s.startSec)}-${formatSec(s.endSec)}]${s.edited ? '（人工补录）' : ''} ${s.text.trim()}`)
    .join('\n');
}

export function buildCitations(segments: ContextSegment[]): Citation[] {
  return sortSegments(segments).map((s, index) => ({
    index: index + 1,
    title: segmentLabel(s),
    clipId: s.clipId,
    startSec: s.startSec,
    endSec: s.endSec,
  }));
}

const SYSTEM_PROMPT = [
  '你是一名中学课堂答疑助教。',
  '只依据给定的课堂转写片段回答学生的问题。',
  '如果片段内容不足以支撑结论，必须在 conclusion 中明确说明依据不足，不要编造老师没有讲过的话。',
  '只输出一个 JSON 对象，不要输出其它文字，格式为：',
  '{"conclusion":"一句话结论","reasoning":"依据与推导","pitfall":"容易错的地方"}',
].join('\n');

export function parseLlmAnswer(content: string): { conclusion: string; reasoning: string; pitfall: string } {
  const start = content.indexOf('{');
  const end = content.lastIndexOf('}');
  if (start >= 0 && end > start) {
    try {
      const parsed = JSON.parse(content.slice(start, end + 1)) as Partial<{
        conclusion: string;
        reasoning: string;
        pitfall: string;
      }>;
      if (parsed.conclusion || parsed.reasoning) {
        return {
          conclusion: parsed.conclusion ?? '',
          reasoning: parsed.reasoning ?? '',
          pitfall: parsed.pitfall ?? '',
        };
      }
    } catch {
      /* 落到下面的兜底 */
    }
  }
  return { conclusion: content.trim(), reasoning: '（模型未返回结构化结果，以上为原始输出）', pitfall: '' };
}

export function noEvidenceAnswer(question: Question, segments: ContextSegment[]): Answer {
  return {
    id: randomUUID(),
    questionId: question.id,
    conclusion: '这段课堂内容里没有可用的识别文本，无法据此回答；建议先完成片段识别，或课后直接问老师。',
    reasoning: '为避免编造老师没有讲过的内容，缺少可依据的课堂文本时不做推测性回答。',
    pitfall: '没有依据时不要硬记结论，先回去核对课堂原声。',
    citations: buildCitations(segments),
    createdAt: new Date().toISOString(),
  };
}

export async function answerWithSegments(
  question: Question,
  segments: ContextSegment[],
  transcript?: string,
  env: NodeJS.ProcessEnv = process.env,
): Promise<Answer> {
  const usable = usableSegments(segments);
  if (usable.length === 0) {
    return noEvidenceAnswer(question, segments);
  }

  const config = llmConfig(env);
  if (!config.enabled) {
    const fallback = mockAnswer(question, transcript);
    return { ...fallback, citations: buildCitations(usable) };
  }

  const userPrompt = [`学生的问题：${question.text}`, '', '课堂转写片段：', segmentsToContext(segments)].join('\n');

  try {
    const res = await fetch(`${config.baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(config.apiKey ? { Authorization: `Bearer ${config.apiKey}` } : {}),
      },
      body: JSON.stringify({
        model: config.model,
        messages: [
          { role: 'system', content: SYSTEM_PROMPT },
          { role: 'user', content: userPrompt },
        ],
        temperature: 0.2,
        max_tokens: Number(env.LLM_MAX_TOKENS ?? 800) || 800,
        stream: false,
      }),
      signal: AbortSignal.timeout(config.timeoutSec * 1000),
    });
    if (!res.ok) {
      throw new Error(`模型服务返回 ${res.status}`);
    }
    const data = (await res.json()) as { choices?: { message?: { content?: string } }[] };
    const content = data.choices?.[0]?.message?.content ?? '';
    const parsed = parseLlmAnswer(content);
    return {
      id: randomUUID(),
      questionId: question.id,
      conclusion: parsed.conclusion,
      reasoning: parsed.reasoning,
      pitfall: parsed.pitfall,
      citations: buildCitations(usable),
      createdAt: new Date().toISOString(),
    };
  } catch (error) {
    const fallback = mockAnswer(question, transcript);
    return {
      ...fallback,
      reasoning: `模型调用失败（${(error as Error).message}），以下为本地知识库兜底回答。`,
      citations: buildCitations(usable),
    };
  }
}
