import {
  Answer,
  ApiRoutes,
  ClassRoom,
  Course,
  Mark,
  Question,
  QuestionWithAnswers,
  RecordingChunk,
} from '@cqa/shared';

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json' },
    ...init,
  });
  if (!res.ok) {
    throw new Error('request failed: ' + res.status);
  }
  return (await res.json()) as T;
}

export const api = {
  getClasses: () => request<ClassRoom[]>(ApiRoutes.classes),
  getCourses: (classId?: string) => request<Course[]>(ApiRoutes.courses(classId)),
  getCourse: (id: string) => request<Course | null>(ApiRoutes.course(id)),
  getMarks: (courseId: string) => request<Mark[]>(ApiRoutes.marks(courseId)),
  createMark: (courseId: string, payload: { studentId: string; timestampSec: number; chunkId?: string }) =>
    request<Mark>(ApiRoutes.marks(courseId), { method: 'POST', body: JSON.stringify(payload) }),
  uploadChunk: (
    courseId: string,
    payload: { seq: number; startSec: number; endSec: number; path?: string },
  ) => request<RecordingChunk>(ApiRoutes.chunks(courseId), { method: 'POST', body: JSON.stringify(payload) }),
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
