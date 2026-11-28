import { Answer, ApiRoutes, ClassRoom, Course, Mark, Question } from '@cqa/shared';

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, { headers: { 'Content-Type': 'application/json' }, ...init });
  if (!res.ok) throw new Error('request failed: ' + res.status);
  return (await res.json()) as T;
}

export interface QaThread {
  question: Question;
  answers: Answer[];
}

export interface CourseQa {
  mark: Mark;
  threads: QaThread[];
}

export const adminApi = {
  getClasses: () => request<ClassRoom[]>(ApiRoutes.classes),
  getCourses: (classId?: string) => request<Course[]>(ApiRoutes.courses(classId)),
  getCourse: (id: string) => request<Course | null>(ApiRoutes.course(id)),
  getMarks: (courseId: string) => request<Mark[]>(ApiRoutes.marks(courseId)),
  getCourseQa: (courseId: string) => request<CourseQa[]>('/api/courses/' + courseId + '/qa'),
};
