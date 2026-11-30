import { Body, Controller, Get, Param, Post, Query, UploadedFile, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { randomUUID } from 'crypto';
import { Mark, RecordingChunk } from '@cqa/shared';
import { store } from '../data/store';
import { saveChunkAudio } from '../services/audio-storage';

interface UploadedAudio {
  buffer?: Buffer;
  mimetype?: string;
  originalname?: string;
  size?: number;
}

@Controller('courses')
export class CoursesController {
  @Get()
  list(@Query('classId') classId?: string) {
    return store.getCourses(classId);
  }

  @Get(':id')
  detail(@Param('id') id: string) {
    return store.getCourse(id) ?? null;
  }

  @Get(':id/chunks')
  chunks(@Param('id') id: string) {
    return store.getChunks(id);
  }

  @Get(':id/qa')
  qa(@Param('id') id: string) {
    return store.getMarks(id).map((mark) => ({
      mark,
      threads: store.getQuestionsByMark(mark.id).map((question) => ({
        question,
        answers: store.getAnswersByQuestion(question.id),
      })),
    }));
  }

  @Post(':id/chunks')
  @UseInterceptors(FileInterceptor('file'))
  addChunk(@Param('id') id: string, @Body() body: Partial<RecordingChunk>, @UploadedFile() file?: UploadedAudio) {
    const seq = Number(body.seq ?? 0) || 0;
    const audioPath = file?.buffer && file.buffer.length > 0 ? saveChunkAudio(id, seq, file.buffer) : body.path;
    const chunk: RecordingChunk = {
      id: randomUUID(),
      courseId: id,
      seq,
      startSec: Number(body.startSec ?? 0) || 0,
      endSec: Number(body.endSec ?? 0) || 0,
      path: audioPath,
      uploaded: true,
    };
    const existing = store.getChunks(id).find((c) => c.seq === seq);
    if (existing) {
      const patch: Partial<RecordingChunk> = {
        courseId: chunk.courseId,
        seq: chunk.seq,
        startSec: chunk.startSec,
        endSec: chunk.endSec,
        path: chunk.path,
        uploaded: chunk.uploaded,
      };
      return store.updateChunk(existing.id, patch) ?? existing;
    }
    return store.addChunk(chunk);
  }

  @Get(':id/marks')
  marks(@Param('id') id: string) {
    return store.getMarks(id);
  }

  @Get(':id/clips')
  clips(@Param('id') id: string) {
    return store.getClipsByCourse(id);
  }

  @Post(':id/marks')
  addMark(@Param('id') id: string, @Body() body: { studentId?: string; timestampSec?: number; chunkId?: string }) {
    const mark: Mark = {
      id: randomUUID(),
      courseId: id,
      studentId: body.studentId ?? 'anonymous',
      timestampSec: body.timestampSec ?? 0,
      chunkId: body.chunkId,
      createdAt: new Date().toISOString(),
    };
    return store.addMark(mark);
  }
}
