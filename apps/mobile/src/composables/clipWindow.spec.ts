import { describe, expect, it } from 'vitest';
import {
  CLIP_GROUP_MAX_CLIPS,
  CLIP_MIN_LENGTH_SEC,
  clampClipWindow,
  clipExcerpt,
  clipListLabel,
  defaultClipWindow,
  formatClipSec,
  groupCandidateClips,
  normalizeClipGroupName,
  planAddClipToGroup,
} from '@cqa/shared';

describe('片段窗口计算', () => {
  it('默认覆盖标记点前后各 15 秒', () => {
    expect(defaultClipWindow(120, 600)).toMatchObject({ startSec: 105, endSec: 135, adjusted: false });
  });

  it('标记点靠近开头时起点收窄到 0', () => {
    expect(defaultClipWindow(5, 600)).toMatchObject({ startSec: 0, endSec: 20 });
  });

  it('标记点靠近结尾时终点收窄到已录制时长', () => {
    const w = defaultClipWindow(58, 60);
    expect(w.startSec).toBe(43);
    expect(w.endSec).toBe(60);
    expect(w.adjusted).toBe(true);
  });

  it('超出已录制时长被收窄', () => {
    expect(clampClipWindow(10, 999, 60)).toMatchObject({ startSec: 10, endSec: 60 });
  });

  it('过短窗口被扩展到最小长度', () => {
    const w = clampClipWindow(20, 22, 60);
    expect(w.endSec - w.startSec).toBeGreaterThanOrEqual(CLIP_MIN_LENGTH_SEC);
    expect(w.adjusted).toBe(true);
  });

  it('时长为 0 时收窄为 0 长度并标记为已调整', () => {
    expect(clampClipWindow(0, 5, 0)).toMatchObject({ startSec: 0, endSec: 0, adjusted: true });
  });

  it('反向输入被交换为正确顺序', () => {
    expect(clampClipWindow(30, 10, 60)).toMatchObject({ startSec: 10, endSec: 30 });
  });
});

describe('分组片段上限', () => {
  it('空分组可以加入片段', () => {
    expect(planAddClipToGroup([], 'c1')).toMatchObject({ outcome: 'added', clipIds: ['c1'] });
  });

  it('重复加入同一片段不产生重复项', () => {
    expect(planAddClipToGroup(['c1'], 'c1')).toMatchObject({ outcome: 'duplicated', clipIds: ['c1'] });
  });

  it(`达到 ${CLIP_GROUP_MAX_CLIPS} 个后拒绝继续加入`, () => {
    expect(planAddClipToGroup(['c1', 'c2', 'c3'], 'c4')).toMatchObject({
      outcome: 'full',
      clipIds: ['c1', 'c2', 'c3'],
    });
  });
});

describe('分组名称', () => {
  it('去掉首尾空格', () => {
    expect(normalizeClipGroupName('  递归出口 ')).toBe('递归出口');
  });

  it('空名称或超长名称不合法', () => {
    expect(normalizeClipGroupName('   ')).toBeNull();
    expect(normalizeClipGroupName('x'.repeat(21))).toBeNull();
  });
});

describe('片段列表展示', () => {
  it('把秒数格式化为 mm:ss', () => {
    expect(formatClipSec(0)).toBe('00:00');
    expect(formatClipSec(75)).toBe('01:15');
  });

  it('时间范围展示为起止区间', () => {
    expect(clipListLabel({ startSec: 10, endSec: 20 })).toBe('00:10 – 00:20');
  });

  it('无文本时给出占位说明', () => {
    expect(clipExcerpt('   ')).toBe('（无文本）');
  });

  it('长文本截断并加省略号', () => {
    const long = '这是一段很长的识别文本用于测试截断行为是否正确';
    const result = clipExcerpt(long, 10);
    expect(result.endsWith('…')).toBe(true);
    expect(result.length).toBe(11);
    expect(result.startsWith(long.slice(0, 10))).toBe(true);
    expect(clipExcerpt('短文本', 10)).toBe('短文本');
  });

  it('候选片段排除已在分组内的', () => {
    const clips = [{ id: 'a' }, { id: 'b' }, { id: 'c' }];
    expect(groupCandidateClips(clips, ['b'])).toEqual([{ id: 'a' }, { id: 'c' }]);
  });
});
