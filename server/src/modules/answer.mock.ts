import { randomUUID } from 'crypto';
import { Answer, Question } from '@cqa/shared';

interface KbEntry {
  keywords: string[];
  conclusion: string;
  reasoning: string;
  pitfall: string;
}

const KB: KbEntry[] = [
  {
    keywords: ['对称轴', '二次函数', '顶点', '配方'],
    conclusion: '二次函数的对称轴是 x = -b/(2a)。',
    reasoning:
      '把 y = ax² + bx + c 配方成 y = a(x + b/2a)² + …，括号内为 0 时取到最值，所以 x = -b/(2a)。',
    pitfall: '别把 -b/(2a) 写成 b/(2a)，符号最容易丢。',
  },
  {
    keywords: ['牛顿', '加速度', '合力', 'f=ma', '受力'],
    conclusion: '牛顿第二定律为 F = ma，合力等于质量乘加速度。',
    reasoning: '先对物体受力分析求出合力，再代入 F = ma 求加速度，方向与合力一致。',
    pitfall: '加速度方向由合力决定，别拿某个分力的方向代替。',
  },
  {
    keywords: ['配平', '方程式', '化学式', '氧化'],
    conclusion: '配平化学方程式要使两边各元素原子个数相等。',
    reasoning: '先配结构最复杂的物质，再用最小公倍数法调系数，最后用氧或氢核对。',
    pitfall: '只能改系数，绝对不能改化学式的下标。',
  },
];

export function mockAnswer(question: Question, transcript?: string): Answer {
  const text = question.text.toLowerCase();
  const hit = KB.find((entry) => entry.keywords.some((k) => text.includes(k.toLowerCase())));

  const base = hit ?? {
    conclusion: '这个问题我无法在现有资料中确认，建议课后问一下老师。',
    reasoning: '没有匹配到教材条目或课堂片段，为避免误导，不做推测性回答。',
    pitfall: '不确定的知识点不要直接背结论，先核对老师讲法。',
  };

  const citations = transcript
    ? [{ index: 1, title: '课堂片段（本节课转写）' }]
    : [{ index: 1, title: '通用学科知识（无课堂片段）' }];

  return {
    id: randomUUID(),
    questionId: question.id,
    conclusion: base.conclusion,
    reasoning: base.reasoning,
    pitfall: base.pitfall,
    citations,
    createdAt: new Date().toISOString(),
  };
}
