import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { AppModule } from './app.module';
import * as dotenv from 'dotenv';

dotenv.config();

async function bootstrap() {
  const port = Number(process.env.PORT);

  if (
    !Number.isInteger(port) ||
    port < 1 ||
    port > 65535
  ) {
    throw new Error(
      'Invalid PORT. Set PORT in .env (example: PORT=3000).',
    );
  }

  const app = await NestFactory.create(AppModule);

  // Global validation pipe: strip unknown fields, reject invalid input
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,           // strip fields not in DTO
      forbidNonWhitelisted: true, // reject requests with extra fields
      transform: true,           // auto-transform types (string -> number etc.)
    }),
  );

  await app.listen(port);

  console.log(`Server running on port ${port}`);
}

bootstrap();