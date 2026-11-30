import {
  Answer,
  ApiRoutes,
  ClassRoom,
  Clip,
  ClipGroup,
  ClipGroupDetail,
  Course,
  Mark,
  Question,
  QuestionWithAnswers,
  RecordingChunk,
} from '@cqa/shared';

const NETWORK_ERROR_MESSAGE = '无法连接后台服务，请检查网络或后台地址';

export class HttpError extends Error {}

let activeBase: string | null = null;

function httpErrorMessage(status: number): string {
  if (status === 400) return '请求参数不正确（400）';
  if (status === 403) return '没有权限（403）';
  if (status === 404) return '请求的资源不存在（404）';
  if (status >= 500) return `服务端错误（${status}）`;
  return `请求失败（${status}）`;
}

export function resolveApiBases(): string[] {
  const raw = import.meta.env.VITE_API_BASE;
  const configured = (typeof raw === 'string' ? raw : '')
    .split(',')
    .map((item) => item.trim().replace(/\/+$/, ''))
    .filter((item) => item.length > 0);
  const bases = [...new Set(configured)];
  if (!bases.includes('')) bases.push('');
  return bases;
}

export function resolveApiBase(): string {
  return resolveApiBases()[0] ?? '';
}

export function resolveRequestUrl(url: string, base: string = resolveApiBase()): string {
  return base + url;
}

async function request<T>(url: string, init?: RequestInit, options: { json?: boolean } = {}): Promise<T> {
  const bases = resolveApiBases();
  const order =
    activeBase && bases.includes(activeBase) ? [activeBase, ...bases.filter((base) => base !== activeBase)] : bases;

  for (const base of order) {
    let res: Response;
    try {
      res = await fetch(resolveRequestUrl(url, base), {
        headers: options.json === false ? undefined : { 'Content-Type': 'application/json' },
        ...init,
      });
    } catch {
      // 仅网络层失败才换下一个候选地址；HTTP 错误说明地址是对的，直接反馈。
      continue;
    }
    activeBase = base;
    if (!res.ok) {
      const detail = (await res.json().catch(() => null)) as { message?: string | string[] } | null;
      const message = Array.isArray(detail?.message) ? detail?.message.join('；') : detail?.message;
      throw new HttpError(message || httpErrorMessage(res.status));
    }
    return (await res.json()) as T;
  }

  throw new Error(NETWORK_ERROR_MESSAGE);
}

export const api = {
  getClasses: () => request<ClassRoom[]>(ApiRoutes.classes),
  getCourses: (classId?: string) => request<Course[]>(ApiRoutes.courses(classId)),
  getCourse: (id: string) => request<Course | null>(ApiRoutes.course(id)),
  getChunks: (courseId: string) => request<RecordingChunk[]>(ApiRoutes.chunks(courseId)),
  getCourseClips: (courseId: string) => request<Clip[]>(ApiRoutes.courseClips(courseId)),
  getMarks: (courseId: string) => request<Mark[]>(ApiRoutes.marks(courseId)),
  createMark: (courseId: string, payload: { studentId: string; timestampSec: number; chunkId?: string }) =>
    request<Mark>(ApiRoutes.marks(courseId), { method: 'POST', body: JSON.stringify(payload) }),
  deleteMark: (markId: string, studentId: string) =>
    request<{ deleted: boolean }>(`${ApiRoutes.mark(markId)}?studentId=${encodeURIComponent(studentId)}`, {
      method: 'DELETE',
    }),
  uploadChunk: (courseId: string, payload: { seq: number; startSec: number; endSec: number; blob?: Blob }) => {
    const form = new FormData();
    form.append('seq', String(payload.seq));
    form.append('startSec', String(payload.startSec));
    form.append('endSec', String(payload.endSec));
    if (payload.blob) form.append('file', payload.blob, `chunk-${payload.seq}.webm`);
    return request<RecordingChunk>(ApiRoutes.chunks(courseId), { method: 'POST', body: form }, { json: false });
  },
  transcribeClip: (payload: {
    courseId: string;
    markId?: string;
    studentId: string;
    startSec: number;
    endSec: number;
  }) => request<Clip>(ApiRoutes.clipTranscribe, { method: 'POST', body: JSON.stringify(payload) }),
  getClipsByMark: (markId: string) => request<Clip[]>(ApiRoutes.clipsByMark(markId)),
  deleteClip: (clipId: string) => request<{ deleted: boolean }>(ApiRoutes.clip(clipId), { method: 'DELETE' }),
  saveClipText: (clipId: string, text: string) =>
    request<Clip>(ApiRoutes.clipText(clipId), { method: 'POST', body: JSON.stringify({ text }) }),
  createClipGroup: (payload: { courseId: string; studentId: string; name?: string }) =>
    request<ClipGroup>(ApiRoutes.clipGroups, { method: 'POST', body: JSON.stringify(payload) }),
  getClipGroups: (courseId: string) => request<ClipGroup[]>(ApiRoutes.clipGroupsByCourse(courseId)),
  renameClipGroup: (groupId: string, name: string) =>
    request<ClipGroup>(ApiRoutes.clipGroup(groupId), { method: 'PATCH', body: JSON.stringify({ name }) }),
  getClipGroup: (groupId: string) => request<ClipGroupDetail>(ApiRoutes.clipGroup(groupId)),
  removeClipFromGroup: (groupId: string, clipId: string) =>
    request<ClipGroupDetail>(ApiRoutes.clipGroupClip(groupId, clipId), { method: 'DELETE' }),
  deleteClipGroup: (groupId: string) =>
    request<{ deleted: boolean }>(ApiRoutes.clipGroup(groupId), { method: 'DELETE' }),
  addClipToGroup: (groupId: string, clipId: string) =>
    request<ClipGroupDetail>(ApiRoutes.clipGroupClips(groupId), {
      method: 'POST',
      body: JSON.stringify({ clipId }),
    }),
  askClipGroup: (groupId: string, payload: { text: string; studentId: string }) =>
    request<{ question: Question; answer: Answer; recognizedCount: number; totalCount: number }>(
      ApiRoutes.clipGroupQuestions(groupId),
      { method: 'POST', body: JSON.stringify(payload) },
    ),
  getQuestions: (markId: string) => request<QuestionWithAnswers[]>(ApiRoutes.markQuestions(markId)),
  ask: (markId: string, payload: { studentId: string; text: string }) =>
    request<{ question: Question; answer: Answer }>(ApiRoutes.markQuestions(markId), {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
};

export const currentStudentId = (): string => {
  const key = 'cqa.studentId';
  let id = localStorage.getItem(key);
  if (!id) {
    id = 's-' + Math.random().toString(36).slice(2, 8);
    localStorage.setItem(key, id);
  }
  return id;
};
