import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common';
import { randomUUID } from 'crypto';
import { Mark, RecordingChunk } from '@cqa/shared';
import { store } from '../data/store';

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
  addChunk(@Param('id') id: string, @Body() body: Partial<RecordingChunk>) {
    const chunk: RecordingChunk = {
      id: randomUUID(),
      courseId: id,
      seq: body.seq ?? 0,
      startSec: body.startSec ?? 0,
      endSec: body.endSec ?? 0,
      path: body.path,
      uploaded: true,
    };
    return store.addChunk(chunk);
  }

  @Get(':id/marks')
  marks(@Param('id') id: string) {
    return store.getMarks(id);
  }

  @Post(':id/marks')
  addMark(
    @Param('id') id: string,
    @Body() body: { studentId?: string; timestampSec?: number; chunkId?: string },
  ) {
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
