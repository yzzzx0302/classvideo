import { TranscriptionStatus } from '@cqa/shared';

export const PLACEHOLDER_TRANSCRIPT = '（未配置识别服务，这段音频尚未识别）';

export interface TranscriptionOutcome {
  status: TranscriptionStatus;
  text: string;
  provider: string;
  error?: string;
}

export function transcriptionConfig(env: NodeJS.ProcessEnv = process.env) {
  const baseUrl = (env.ASR_BASE_URL ?? '').trim();
  const apiKey = (env.ASR_API_KEY ?? '').trim();
  const model = (env.ASR_MODEL ?? 'whisper-1').trim();
  const timeoutSec = Number(env.ASR_TIMEOUT_SEC ?? 60) || 60;
  return { baseUrl, apiKey, model, timeoutSec, enabled: baseUrl.length > 0 };
}

export function isRecognized(status: TranscriptionStatus): boolean {
  return status === 'done';
}

export async function transcribeAudio(
  audio: Buffer,
  options: { filename: string; mimeType: string; env?: NodeJS.ProcessEnv },
): Promise<TranscriptionOutcome> {
  const config = transcriptionConfig(options.env ?? process.env);
  if (!config.enabled) {
    return { status: 'placeholder', provider: 'placeholder', text: PLACEHOLDER_TRANSCRIPT };
  }
  if (audio.length === 0) {
    return { status: 'failed', provider: config.model, text: '', error: '该片段尚未上传音频，无法识别' };
  }

  const form = new FormData();
  form.append('model', config.model);
  form.append('file', new Blob([audio], { type: options.mimeType }), options.filename);

  try {
    const res = await fetch(`${config.baseUrl.replace(/\/+$/, '')}/audio/transcriptions`, {
      method: 'POST',
      headers: config.apiKey ? { Authorization: `Bearer ${config.apiKey}` } : undefined,
      body: form,
      signal: AbortSignal.timeout(config.timeoutSec * 1000),
    });
    if (!res.ok) {
      return { status: 'failed', provider: config.model, text: '', error: `识别服务返回 ${res.status}` };
    }
    const data = (await res.json()) as { text?: string };
    return { status: 'done', provider: config.model, text: data.text ?? '' };
  } catch (error) {
    return { status: 'failed', provider: config.model, text: '', error: (error as Error).message };
  }
}
