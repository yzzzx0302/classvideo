import { Body, Controller, Delete, Get, NotFoundException, Param, Post } from '@nestjs/common';
import { randomUUID } from 'crypto';
import { Clip, clampClipWindow } from '@cqa/shared';
import { store } from '../data/store';
import { readWindowAudio } from '../services/audio-storage';
import { transcribeAudio } from '../services/transcription.service';

interface TranscribeBody {
  courseId?: string;
  markId?: string;
  studentId?: string;
  startSec?: number;
  endSec?: number;
}

@Controller('clips')
export class ClipsController {
  @Post('transcribe')
  async transcribe(@Body() body: TranscribeBody): Promise<Clip> {
    const courseId = String(body.courseId ?? '');
    if (!store.getCourse(courseId)) throw new NotFoundException('课程不存在');

    const chunks = store.getChunks(courseId);
    const recordedSec = chunks.reduce((max, c) => Math.max(max, c.endSec), 0);
    const fallbackEnd = Number(body.endSec ?? 0) || 30;
    const window = clampClipWindow(
      Number(body.startSec ?? 0),
      Number(body.endSec ?? 0) || fallbackEnd,
      recordedSec > 0 ? recordedSec : fallbackEnd,
    );

    const studentId = String(body.studentId ?? 'anonymous');
    const markId = body.markId ? String(body.markId) : undefined;
    const audio = readWindowAudio(window.startSec, window.endSec, chunks);
    const outcome = await transcribeAudio(audio.buffer, {
      filename: `clip-${window.startSec}-${window.endSec}.webm`,
      mimeType: 'audio/webm',
    });

    const now = new Date().toISOString();
    const existing = markId
      ? store
          .getClipsByMark(markId)
          .find((c) => c.studentId === studentId && c.startSec === window.startSec && c.endSec === window.endSec)
      : undefined;

    if (existing) {
      return (
        store.updateClip(existing.id, {
          status: outcome.status,
          text: outcome.text,
          provider: outcome.provider,
          error: outcome.error,
          actualStartSec: audio.actualStartSec,
          actualEndSec: audio.actualEndSec,
        }) ?? existing
      );
    }

    const clip: Clip = {
      id: randomUUID(),
      courseId,
      markId,
      studentId,
      startSec: window.startSec,
      endSec: window.endSec,
      actualStartSec: audio.actualStartSec,
      actualEndSec: audio.actualEndSec,
      status: outcome.status,
      text: outcome.text,
      provider: outcome.provider,
      error: outcome.error,
      createdAt: now,
      updatedAt: now,
    };
    return store.addClip(clip);
  }

  @Get(':id')
  detail(@Param('id') id: string): Clip {
    const clip = store.getClip(id);
    if (!clip) throw new NotFoundException('片段不存在');
    return clip;
  }

  @Post(':id/text')
  saveText(@Param('id') id: string, @Body() body: { text?: string }): Clip {
    const clip = store.getClip(id);
    if (!clip) throw new NotFoundException('片段不存在');
    return store.updateClip(id, { editedText: String(body.text ?? '') }) ?? clip;
  }

  @Delete(':id')
  remove(@Param('id') id: string): { deleted: boolean } {
    return { deleted: store.removeClip(id) };
  }
}
