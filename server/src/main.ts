import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule);
  app.setGlobalPrefix('api');
  app.enableCors();
  const port = Number(process.env.PORT) || 3100;
  await app.listen(port);
  console.log(`API server listening on http://127.0.0.1:${port}/api`);
}

void bootstrap();
