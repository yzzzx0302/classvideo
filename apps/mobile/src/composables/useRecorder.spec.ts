import { describe, expect, it } from 'vitest';
import { classifyRecorderError, createRecorderError } from './useRecorder';

describe('录音错误分类', () => {
  it('把授权被拒识别为 permission-denied', () => {
    expect(classifyRecorderError(new DOMException('denied', 'NotAllowedError')).kind).toBe('permission-denied');
  });

  it('把永久拒绝（SecurityError）识别为 permission-denied', () => {
    expect(classifyRecorderError(new DOMException('blocked', 'SecurityError')).kind).toBe('permission-denied');
  });

  it('把普通对象形式的拒绝错误也识别为 permission-denied', () => {
    expect(classifyRecorderError({ name: 'NotAllowedError', message: 'denied' }).kind).toBe('permission-denied');
  });

  it('已分类的错误保持原样', () => {
    const error = createRecorderError('unsupported', '当前环境不支持录音');
    expect(classifyRecorderError(error)).toBe(error);
  });

  it('环境不支持与授权被拒属于不同类别', () => {
    const unsupported = createRecorderError('unsupported', '当前环境不支持录音');
    const denied = classifyRecorderError(new DOMException('denied', 'NotAllowedError'));

    expect(unsupported.kind).not.toBe(denied.kind);
  });

  it('其他错误归类为 unknown 并保留原始信息', () => {
    const error = classifyRecorderError(new Error('device busy'));

    expect(error.kind).toBe('unknown');
    expect(error.message).toContain('device busy');
  });

  it('非 Error 值也能处理', () => {
    const error = classifyRecorderError('boom');

    expect(error.kind).toBe('unknown');
    expect(error.message).toBe('录音启动失败，请重试');
  });
});
