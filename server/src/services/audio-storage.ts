import fs from 'fs';
import path from 'path';
import { RecordingChunk } from '@cqa/shared';

const serverRoot = path.join(__dirname, '..', '..');
const audioRoot = path.join(serverRoot, 'data', 'audio');

export function saveChunkAudio(courseId: string, seq: number, data: Buffer): string {
  const dir = path.join(audioRoot, courseId);
  fs.mkdirSync(dir, { recursive: true });
  const file = path.join(dir, `chunk-${String(seq).padStart(4, '0')}.webm`);
  fs.writeFileSync(file, data);
  return path.relative(serverRoot, file);
}

export function resolveAudioPath(relativePath: string): string {
  return path.join(serverRoot, relativePath);
}

export interface WindowAudio {
  buffer: Buffer;
  actualStartSec: number;
  actualEndSec: number;
  chunkSeqs: number[];
  available: boolean;
}

/**
 * 取出覆盖 [startSec, endSec) 的分片音频。分片来自同一次 MediaRecorder 会话，
 * 按序拼接可还原为连续流；返回的起止时间是实际可用范围。
 */
export function readWindowAudio(startSec: number, endSec: number, chunks: RecordingChunk[]): WindowAudio {
  const covering = chunks.filter((c) => c.endSec > startSec && c.startSec < endSec).sort((a, b) => a.seq - b.seq);

  const parts: Buffer[] = [];
  const chunkSeqs: number[] = [];
  for (const chunk of covering) {
    if (!chunk.path) continue;
    try {
      parts.push(fs.readFileSync(resolveAudioPath(chunk.path)));
      chunkSeqs.push(chunk.seq);
    } catch {
      continue;
    }
  }

  if (parts.length === 0) {
    return {
      buffer: Buffer.alloc(0),
      actualStartSec: startSec,
      actualEndSec: endSec,
      chunkSeqs,
      available: false,
    };
  }

  const firstChunk = covering.find((c) => c.seq === chunkSeqs[0]);
  const lastChunk = covering.find((c) => c.seq === chunkSeqs[chunkSeqs.length - 1]);
  return {
    buffer: Buffer.concat(parts),
    actualStartSec: Math.max(startSec, firstChunk ? firstChunk.startSec : startSec),
    actualEndSec: Math.min(endSec, lastChunk ? lastChunk.endSec : endSec),
    chunkSeqs,
    available: true,
  };
}
