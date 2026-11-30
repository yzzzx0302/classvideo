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
  clipGroupId?: string;
}

export interface Citation {
  index: number;
  title: string;
  page?: string;
  url?: string;
  clipId?: string;
  startSec?: number;
  endSec?: number;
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

export type TranscriptionStatus = 'processing' | 'done' | 'failed' | 'placeholder';

export interface Clip {
  id: string;
  courseId: string;
  markId?: string;
  studentId: string;
  startSec: number;
  endSec: number;
  actualStartSec: number;
  actualEndSec: number;
  status: TranscriptionStatus;
  text: string;
  editedText?: string;
  provider: string;
  error?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ClipGroup {
  id: string;
  courseId: string;
  studentId: string;
  name?: string;
  clipIds: string[];
  createdAt: string;
}

export interface ClipGroupDetail {
  group: ClipGroup;
  clips: Clip[];
}
