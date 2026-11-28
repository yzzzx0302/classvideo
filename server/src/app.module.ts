import { Module } from '@nestjs/common';
import { ClassesController } from './modules/classes.controller';
import { CoursesController } from './modules/courses.controller';
import { MarksController } from './modules/marks.controller';
import { QuestionsController } from './modules/questions.controller';

@Module({
  controllers: [ClassesController, CoursesController, MarksController, QuestionsController],
})
export class AppModule {}
