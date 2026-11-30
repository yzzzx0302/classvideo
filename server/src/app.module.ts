import { Module } from '@nestjs/common';
import { ClassesController } from './modules/classes.controller';
import { ClipGroupsController } from './modules/clip-groups.controller';
import { ClipsController } from './modules/clips.controller';
import { CoursesController } from './modules/courses.controller';
import { MarksController } from './modules/marks.controller';
import { QuestionsController } from './modules/questions.controller';

@Module({
  controllers: [
    ClassesController,
    CoursesController,
    MarksController,
    QuestionsController,
    ClipsController,
    ClipGroupsController,
  ],
})
export class AppModule {}
