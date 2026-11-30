import fs from 'fs';
import path from 'path';
import { Answer, ClassRoom, Clip, ClipGroup, Course, Mark, Question, RecordingChunk } from '@cqa/shared';
import { seedChunks, seedClasses, seedCourses } from './seed';

interface Db {
  classes: ClassRoom[];
  courses: Course[];
  chunks: RecordingChunk[];
  marks: Mark[];
  questions: Question[];
  answers: Answer[];
  clips: Clip[];
  clipGroups: ClipGroup[];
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
    clips: [],
    clipGroups: [],
  };
}

function save(next: Db): void {
  fs.mkdirSync(path.dirname(dataFile), { recursive: true });
  fs.writeFileSync(dataFile, JSON.stringify(next, null, 2), 'utf8');
}

function load(): Db {
  try {
    const parsed = JSON.parse(fs.readFileSync(dataFile, 'utf8')) as Partial<Db>;
    const fresh = emptyDb();
    return {
      ...fresh,
      ...parsed,
      clips: parsed.clips ?? [],
      clipGroups: parsed.clipGroups ?? [],
    };
  } catch {
    const fresh = emptyDb();
    save(fresh);
    return fresh;
  }
}

const db: Db = load();

export const store = {
  getClasses: (): ClassRoom[] => db.classes,
  getCourses: (classId?: string): Course[] => (classId ? db.courses.filter((c) => c.classId === classId) : db.courses),
  getCourse: (id: string): Course | undefined => db.courses.find((c) => c.id === id),
  addChunk: (chunk: RecordingChunk): RecordingChunk => {
    db.chunks.push(chunk);
    save(db);
    return chunk;
  },
  getChunks: (courseId: string): RecordingChunk[] => db.chunks.filter((c) => c.courseId === courseId),
  updateChunk: (id: string, patch: Partial<RecordingChunk>): RecordingChunk | undefined => {
    const chunk = db.chunks.find((c) => c.id === id);
    if (!chunk) return undefined;
    Object.assign(chunk, patch);
    save(db);
    return chunk;
  },
  addMark: (mark: Mark): Mark => {
    db.marks.push(mark);
    save(db);
    return mark;
  },
  getMarks: (courseId: string): Mark[] =>
    db.marks.filter((m) => m.courseId === courseId).sort((a, b) => b.timestampSec - a.timestampSec),
  getMark: (id: string): Mark | undefined => db.marks.find((m) => m.id === id),
  removeMark: (id: string): boolean => {
    const mark = db.marks.find((m) => m.id === id);
    if (!mark) return false;
    const questionIds = db.questions.filter((q) => q.markId === id).map((q) => q.id);
    const clipIds = db.clips.filter((c) => c.markId === id).map((c) => c.id);
    db.marks = db.marks.filter((m) => m.id !== id);
    db.questions = db.questions.filter((q) => q.markId !== id);
    db.answers = db.answers.filter((a) => !questionIds.includes(a.questionId));
    db.clips = db.clips.filter((c) => c.markId !== id);
    db.clipGroups = db.clipGroups.map((g) => ({ ...g, clipIds: g.clipIds.filter((cid) => !clipIds.includes(cid)) }));
    save(db);
    return true;
  },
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
  getAnswersByQuestion: (questionId: string): Answer[] => db.answers.filter((a) => a.questionId === questionId),
  addClip: (clip: Clip): Clip => {
    db.clips.push(clip);
    save(db);
    return clip;
  },
  updateClip: (id: string, patch: Partial<Clip>): Clip | undefined => {
    const clip = db.clips.find((c) => c.id === id);
    if (!clip) return undefined;
    Object.assign(clip, patch, { updatedAt: new Date().toISOString() });
    save(db);
    return clip;
  },
  getClip: (id: string): Clip | undefined => db.clips.find((c) => c.id === id),
  removeClip: (id: string): boolean => {
    const exists = db.clips.some((c) => c.id === id);
    if (!exists) return false;
    db.clips = db.clips.filter((c) => c.id !== id);
    db.clipGroups = db.clipGroups.map((g) => ({ ...g, clipIds: g.clipIds.filter((cid) => cid !== id) }));
    save(db);
    return true;
  },
  getClipsByMark: (markId: string): Clip[] => db.clips.filter((c) => c.markId === markId),
  getClipsByCourse: (courseId: string): Clip[] =>
    db.clips.filter((c) => c.courseId === courseId).sort((a, b) => a.startSec - b.startSec),
  addClipGroup: (group: ClipGroup): ClipGroup => {
    db.clipGroups.push(group);
    save(db);
    return group;
  },
  getClipGroup: (id: string): ClipGroup | undefined => db.clipGroups.find((g) => g.id === id),
  updateClipGroup: (id: string, patch: Partial<ClipGroup>): ClipGroup | undefined => {
    const group = db.clipGroups.find((g) => g.id === id);
    if (!group) return undefined;
    Object.assign(group, patch);
    save(db);
    return group;
  },
  removeClipGroup: (id: string): boolean => {
    const exists = db.clipGroups.some((g) => g.id === id);
    if (!exists) return false;
    db.clipGroups = db.clipGroups.filter((g) => g.id !== id);
    save(db);
    return true;
  },
  getClipGroupsByCourse: (courseId: string): ClipGroup[] =>
    db.clipGroups.filter((g) => g.courseId === courseId).sort((a, b) => a.createdAt.localeCompare(b.createdAt)),
  addClipToGroup: (groupId: string, clipId: string): ClipGroup | undefined => {
    const group = db.clipGroups.find((g) => g.id === groupId);
    if (!group) return undefined;
    if (!group.clipIds.includes(clipId)) group.clipIds.push(clipId);
    save(db);
    return group;
  },
  removeClipFromGroup: (groupId: string, clipId: string): ClipGroup | undefined => {
    const group = db.clipGroups.find((g) => g.id === groupId);
    if (!group) return undefined;
    group.clipIds = group.clipIds.filter((id) => id !== clipId);
    save(db);
    return group;
  },
  getClipsByIds: (ids: string[]): Clip[] =>
    ids.map((id) => db.clips.find((c) => c.id === id)).filter((c): c is Clip => !!c),
};
