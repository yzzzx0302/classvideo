import { Controller, Get } from '@nestjs/common';
import { store } from '../data/store';

@Controller('classes')
export class ClassesController {
  @Get()
  list() {
    return store.getClasses();
  }
}
