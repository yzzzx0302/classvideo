import { ClassRoom, Course, RecordingChunk } from '@cqa/shared';

export const seedClasses: ClassRoom[] = [
  { id: 'c1', name: '初二（3）班', grade: '八年级', subject: '数学', teacherId: 't1' },
  { id: 'c2', name: '高一（1）班', grade: '高一', subject: '物理', teacherId: 't2' },
  { id: 'c3', name: '初三（2）班', grade: '九年级', subject: '化学', teacherId: 't3' },
];

export const seedCourses: Course[] = [
  {
    id: 'co1',
    classId: 'c1',
    title: '二次函数入门',
    date: '2026-11-28',
    status: 'finished',
    transcript:
      '同学们，今天我们讲二次函数。一般式是 y 等于 a x 平方加 b x 加 c，其中 a 不等于 0。' +
      '我们先把一般式配方，得到顶点式，括号里是 x 加 b 除以 2a 的平方。' +
      '当括号里等于 0 的时候取到最值，所以对称轴就是 x 等于负的 b 除以 2a。' +
      '大家注意，这里 a 不能等于 0，否则就不是二次函数了。',
  },
];

export const seedChunks: RecordingChunk[] = [
  { id: 'ch1', courseId: 'co1', seq: 1, startSec: 0, endSec: 30, uploaded: true },
  { id: 'ch2', courseId: 'co1', seq: 2, startSec: 30, endSec: 60, uploaded: true },
];
