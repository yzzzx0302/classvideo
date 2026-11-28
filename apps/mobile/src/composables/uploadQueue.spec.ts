import { describe, expect, it, vi } from 'vitest';
import { ChunkPayload, createUploadQueue } from './uploadQueue';

const payload = (seq: number): ChunkPayload => ({ seq, startSec: (seq - 1) * 30, endSec: seq * 30 });

describe('createUploadQueue', () => {
  it('正常网络下按顺序上传全部分片', async () => {
    const sent: number[] = [];
    const queue = createUploadQueue(
      async (p) => {
        sent.push(p.seq);
      },
      { baseDelayMs: 1 },
    );

    queue.enqueue(payload(1));
    queue.enqueue(payload(2));
    queue.enqueue(payload(3));
    while (queue.getState().pending > 0) await new Promise((r) => setTimeout(r, 5));

    expect(sent).toEqual([1, 2, 3]);
    expect(queue.getState()).toEqual({ pending: 0, synced: 3, failed: 0 });
  });

  it('临时失败后重试成功', async () => {
    let attempts = 0;
    const queue = createUploadQueue(
      async () => {
        attempts += 1;
        if (attempts < 3) throw new Error('network down');
      },
      { baseDelayMs: 1, maxRetries: 3 },
    );

    queue.enqueue(payload(1));
    while (queue.getState().pending > 0) await new Promise((r) => setTimeout(r, 5));

    expect(attempts).toBe(3);
    expect(queue.getState()).toEqual({ pending: 0, synced: 1, failed: 0 });
  });

  it('超过重试上限后计入 failed 且不阻塞后续分片', async () => {
    const queue = createUploadQueue(
      async (p) => {
        if (p.seq === 1) throw new Error('permanent failure');
      },
      { baseDelayMs: 1, maxRetries: 2 },
    );

    queue.enqueue(payload(1));
    queue.enqueue(payload(2));
    while (queue.getState().pending > 0) await new Promise((r) => setTimeout(r, 5));

    expect(queue.getState()).toEqual({ pending: 0, synced: 1, failed: 1 });
  });

  it('通过 onStateChange 上报状态变化', async () => {
    const onStateChange = vi.fn();
    const queue = createUploadQueue(async () => undefined, { baseDelayMs: 1, onStateChange });

    queue.enqueue(payload(1));
    while (queue.getState().pending > 0) await new Promise((r) => setTimeout(r, 5));

    expect(onStateChange).toHaveBeenCalled();
    expect(onStateChange).toHaveBeenLastCalledWith({ pending: 0, synced: 1, failed: 0 });
  });
});
