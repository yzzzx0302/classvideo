export interface ChunkPayload {
  seq: number;
  startSec: number;
  endSec: number;
  blob?: Blob;
}

export interface UploadQueueState {
  pending: number;
  synced: number;
  failed: number;
}

export interface UploadQueueOptions {
  maxRetries?: number;
  baseDelayMs?: number;
  onStateChange?: (state: UploadQueueState) => void;
}

export type UploadSender = (payload: ChunkPayload) => Promise<unknown>;

interface QueueItem {
  payload: ChunkPayload;
  retries: number;
}

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function createUploadQueue(send: UploadSender, options: UploadQueueOptions = {}) {
  const maxRetries = options.maxRetries ?? 3;
  const baseDelayMs = options.baseDelayMs ?? 800;

  const queue: QueueItem[] = [];
  const stats = { synced: 0, failed: 0 };
  let draining = false;

  function state(): UploadQueueState {
    return { pending: queue.length, synced: stats.synced, failed: stats.failed };
  }

  function report(): void {
    options.onStateChange?.(state());
  }

  async function drain(): Promise<void> {
    if (draining) return;
    draining = true;
    try {
      while (queue.length > 0) {
        const item = queue[0];
        try {
          await send(item.payload);
          queue.shift();
          stats.synced += 1;
        } catch {
          item.retries += 1;
          if (item.retries > maxRetries) {
            queue.shift();
            stats.failed += 1;
          } else {
            await wait(baseDelayMs * 2 ** (item.retries - 1));
          }
        }
        report();
      }
    } finally {
      draining = false;
      report();
    }
  }

  return {
    enqueue(payload: ChunkPayload): void {
      queue.push({ payload, retries: 0 });
      report();
      void drain();
    },
    flush(): void {
      void drain();
    },
    getState(): UploadQueueState {
      return state();
    },
  };
}
