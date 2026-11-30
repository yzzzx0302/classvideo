import { Body, Controller, Delete, Get, Param, Post } from '@nestjs/common';
import { randomUUID } from 'crypto';
import { Question } from '@cqa/shared';
import { store } from '../data/store';
import { mockAnswer } from './answer.mock';

@Controller('marks')
export class MarksController {
  @Get(':id/clips')
  clips(@Param('id') id: string) {
    return store.getClipsByMark(id);
  }

  @Get(':id/questions')
  list(@Param('id') id: string) {
    return store.getQuestionsByMark(id).map((question) => ({
      question,
      answers: store.getAnswersByQuestion(question.id),
    }));
  }

  @Post(':id/questions')
  ask(@Param('id') id: string, @Body() body: { studentId?: string; text: string }) {
    const question: Question = {
      id: randomUUID(),
      markId: id,
      studentId: body.studentId ?? 'anonymous',
      text: body.text,
      createdAt: new Date().toISOString(),
    };
    store.addQuestion(question);

    const mark = store.getMark(id);
    const course = mark ? store.getCourse(mark.courseId) : undefined;
    const answer = mockAnswer(question, course?.transcript);
    store.addAnswer(answer);

    return { question, answer };
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    const mark = store.getMark(id);
    if (!mark) return { deleted: false };
    store.removeMark(id);
    return { deleted: true };
  }
}
