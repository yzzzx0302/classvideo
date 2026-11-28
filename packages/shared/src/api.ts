export const API_PREFIX = '/api';

export const ApiRoutes = {
  classes: `${API_PREFIX}/classes`,
  courses: (classId?: string) =>
    classId ? `${API_PREFIX}/courses?classId=${encodeURIComponent(classId)}` : `${API_PREFIX}/courses`,
  course: (id: string) => `${API_PREFIX}/courses/${id}`,
  chunks: (courseId: string) => `${API_PREFIX}/courses/${courseId}/chunks`,
  marks: (courseId: string) => `${API_PREFIX}/courses/${courseId}/marks`,
  markQuestions: (markId: string) => `${API_PREFIX}/marks/${markId}/questions`,
  answers: (questionId: string) => `${API_PREFIX}/questions/${questionId}/answers`,
} as const;
