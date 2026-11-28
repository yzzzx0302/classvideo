import { Controller, Get, Param, Post } from '@nestjs/common';
import { store } from '../data/store';
import { mockAnswer } from './answer.mock';

@Controller('questions')
export class QuestionsController {
  @Get(':id/answers')
  list(@Param('id') id: string) {
    return store.getAnswersByQuestion(id);
  }

  @Post(':id/answers')
  generate(@Param('id') id: string) {
    const question = store.getQuestion(id);
    if (!question) {
      return [];
    }
    const existing = store.getAnswersByQuestion(id);
    if (existing.length) {
      return existing;
    }
    const mark = store.getMark(question.markId);
    const course = mark ? store.getCourse(mark.courseId) : undefined;
    const answer = mockAnswer(question, course?.transcript);
    store.addAnswer(answer);
    return [answer];
  }
}
