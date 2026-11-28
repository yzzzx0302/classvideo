export interface ClassRoom {
  id: string;
  name: string;
  grade: string;
  subject: string;
  teacherId: string;
}

export type CourseStatus = 'idle' | 'recording' | 'finished';

export interface Course {
  id: string;
  classId: string;
  title: string;
  date: string;
  status: CourseStatus;
  transcript?: string;
}

export interface RecordingChunk {
  id: string;
  courseId: string;
  seq: number;
  startSec: number;
  endSec: number;
  path?: string;
  uploaded: boolean;
}

export interface Mark {
  id: string;
  courseId: string;
  timestampSec: number;
  chunkId?: string;
  studentId: string;
  createdAt: string;
}

export interface Question {
  id: string;
  markId: string;
  studentId: string;
  text: string;
  createdAt: string;
}

export interface Citation {
  index: number;
  title: string;
  page?: string;
  url?: string;
}

export interface Answer {
  id: string;
  questionId: string;
  conclusion: string;
  reasoning: string;
  pitfall: string;
  citations: Citation[];
  createdAt: string;
}

export interface QuestionWithAnswers {
  question: Question;
  answers: Answer[];
}
