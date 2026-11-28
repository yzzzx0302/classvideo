import fs from 'fs';
import path from 'path';
import { Answer, ClassRoom, Course, Mark, Question, RecordingChunk } from '@cqa/shared';
import { seedChunks, seedClasses, seedCourses } from './seed';

interface Db {
  classes: ClassRoom[];
  courses: Course[];
  chunks: RecordingChunk[];
  marks: Mark[];
  questions: Question[];
  answers: Answer[];
}

const dataFile = path.join(__dirname, '..', '..', 'data', 'db.json');

function emptyDb(): Db {
  return {
    classes: seedClasses,
    courses: seedCourses,
    chunks: seedChunks,
    marks: [],
    questions: [],
    answers: [],
  };
}

function save(next: Db): void {
  fs.mkdirSync(path.dirname(dataFile), { recursive: true });
  fs.writeFileSync(dataFile, JSON.stringify(next, null, 2), 'utf8');
}

function load(): Db {
  try {
    return JSON.parse(fs.readFileSync(dataFile, 'utf8')) as Db;
  } catch {
    const fresh = emptyDb();
    save(fresh);
    return fresh;
  }
}

const db: Db = load();

export const store = {
  getClasses: (): ClassRoom[] => db.classes,
  getCourses: (classId?: string): Course[] =>
    classId ? db.courses.filter((c) => c.classId === classId) : db.courses,
  getCourse: (id: string): Course | undefined => db.courses.find((c) => c.id === id),
  addChunk: (chunk: RecordingChunk): RecordingChunk => {
    db.chunks.push(chunk);
    save(db);
    return chunk;
  },
  getChunks: (courseId: string): RecordingChunk[] => db.chunks.filter((c) => c.courseId === courseId),
  addMark: (mark: Mark): Mark => {
    db.marks.push(mark);
    save(db);
    return mark;
  },
  getMarks: (courseId: string): Mark[] =>
    db.marks.filter((m) => m.courseId === courseId).sort((a, b) => b.timestampSec - a.timestampSec),
  getMark: (id: string): Mark | undefined => db.marks.find((m) => m.id === id),
  addQuestion: (q: Question): Question => {
    db.questions.push(q);
    save(db);
    return q;
  },
  getQuestionsByMark: (markId: string): Question[] => db.questions.filter((q) => q.markId === markId),
  getQuestion: (id: string): Question | undefined => db.questions.find((q) => q.id === id),
  addAnswer: (a: Answer): Answer => {
    db.answers.push(a);
    save(db);
    return a;
  },
  getAnswersByQuestion: (questionId: string): Answer[] =>
    db.answers.filter((a) => a.questionId === questionId),
};
