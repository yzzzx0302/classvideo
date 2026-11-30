export const API_PREFIX = '/api';

export const ApiRoutes = {
  classes: `${API_PREFIX}/classes`,
  courses: (classId?: string) =>
    classId ? `${API_PREFIX}/courses?classId=${encodeURIComponent(classId)}` : `${API_PREFIX}/courses`,
  course: (id: string) => `${API_PREFIX}/courses/${id}`,
  chunks: (courseId: string) => `${API_PREFIX}/courses/${courseId}/chunks`,
  courseClips: (courseId: string) => `${API_PREFIX}/courses/${courseId}/clips`,
  marks: (courseId: string) => `${API_PREFIX}/courses/${courseId}/marks`,
  mark: (id: string) => `${API_PREFIX}/marks/${id}`,
  markQuestions: (markId: string) => `${API_PREFIX}/marks/${markId}/questions`,
  answers: (questionId: string) => `${API_PREFIX}/questions/${questionId}/answers`,
  clips: `${API_PREFIX}/clips`,
  clipTranscribe: `${API_PREFIX}/clips/transcribe`,
  clip: (id: string) => `${API_PREFIX}/clips/${id}`,
  clipText: (id: string) => `${API_PREFIX}/clips/${id}/text`,
  clipsByMark: (markId: string) => `${API_PREFIX}/marks/${markId}/clips`,
  clipGroups: `${API_PREFIX}/clip-groups`,
  clipGroupsByCourse: (courseId: string) => `${API_PREFIX}/clip-groups?courseId=${encodeURIComponent(courseId)}`,
  clipGroup: (id: string) => `${API_PREFIX}/clip-groups/${id}`,
  clipGroupClips: (id: string) => `${API_PREFIX}/clip-groups/${id}/clips`,
  clipGroupClip: (id: string, clipId: string) => `${API_PREFIX}/clip-groups/${id}/clips/${clipId}`,
  clipGroupQuestions: (id: string) => `${API_PREFIX}/clip-groups/${id}/questions`,
} as const;
