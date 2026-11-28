import { onUnmounted, ref } from 'vue';

export interface RecorderOptions {
  chunkSeconds?: number;
  onChunk?: (blob: Blob, seq: number, startSec: number, endSec: number) => void;
}

export type RecorderErrorKind = 'unsupported' | 'permission-denied' | 'unknown';

export interface RecorderError extends Error {
  kind: RecorderErrorKind;
}

export function createRecorderError(kind: RecorderErrorKind, message: string): RecorderError {
  const error = new Error(message) as RecorderError;
  error.kind = kind;
  return error;
}

function errorName(error: unknown): string {
  if (typeof error === 'object' && error !== null && 'name' in error) {
    const name = (error as { name?: unknown }).name;
    if (typeof name === 'string') return name;
  }
  return '';
}

export function classifyRecorderError(error: unknown): RecorderError {
  if (error instanceof Error && 'kind' in error) {
    return error as RecorderError;
  }
  const name = errorName(error);
  if (name === 'NotAllowedError' || name === 'PermissionDeniedError' || name === 'SecurityError') {
    return createRecorderError('permission-denied', '麦克风权限被拒绝，请在系统设置中允许本应用使用麦克风后重试');
  }
  return createRecorderError('unknown', error instanceof Error ? error.message : '录音启动失败，请重试');
}

export function useRecorder(options: RecorderOptions = {}) {
  const chunkSeconds = options.chunkSeconds ?? 30;
  const recording = ref(false);
  const paused = ref(false);
  const elapsed = ref(0);
  const chunkCount = ref(0);
  const supported = ref(
    typeof navigator !== 'undefined' && !!navigator.mediaDevices && typeof MediaRecorder !== 'undefined',
  );

  let stream: MediaStream | null = null;
  let recorder: MediaRecorder | null = null;
  let tickTimer: number | null = null;

  function pickMimeType(): string {
    if (typeof MediaRecorder === 'undefined') return '';
    const candidates = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4'];
    return candidates.find((c) => MediaRecorder.isTypeSupported(c)) ?? '';
  }

  function cleanup(): void {
    if (tickTimer !== null) {
      window.clearInterval(tickTimer);
      tickTimer = null;
    }
    if (recorder && recorder.state !== 'inactive') {
      try {
        recorder.stop();
      } catch {
        /* ignore */
      }
    }
    recorder = null;
    if (stream) {
      stream.getTracks().forEach((t) => t.stop());
      stream = null;
    }
  }

  async function start(): Promise<void> {
    if (!supported.value) {
      throw createRecorderError('unsupported', '当前环境不支持录音，请使用支持录音的浏览器或真机 App');
    }
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch (error) {
      throw classifyRecorderError(error);
    }
    const mimeType = pickMimeType();
    recorder = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);

    recorder.ondataavailable = (e: BlobEvent) => {
      if (!e.data || !e.data.size) return;
      chunkCount.value += 1;
      const seq = chunkCount.value;
      const startSec = (seq - 1) * chunkSeconds;
      const endSec = seq * chunkSeconds;
      options.onChunk?.(e.data, seq, startSec, endSec);
    };

    recorder.start(chunkSeconds * 1000);
    recording.value = true;
    paused.value = false;
    elapsed.value = 0;
    chunkCount.value = 0;
    tickTimer = window.setInterval(() => {
      if (!paused.value) elapsed.value += 1;
    }, 1000);
  }

  function pause(): void {
    if (recorder && recorder.state === 'recording') {
      recorder.pause();
      paused.value = true;
    }
  }

  function resume(): void {
    if (recorder && recorder.state === 'paused') {
      recorder.resume();
      paused.value = false;
    }
  }

  function stop(): void {
    cleanup();
    recording.value = false;
    paused.value = false;
  }

  onUnmounted(cleanup);

  return { recording, paused, elapsed, chunkCount, supported, start, pause, resume, stop };
}
