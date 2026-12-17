import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { createValidationPipe } from './common/pipes/validation.pipe.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const config = app.get(ConfigService);

  app.setGlobalPrefix('api/v1');
  const origins = config.get<string>('CORS_ORIGIN');
  app.enableCors({
    origin: origins
      ? origins.split(',').map((o) => o.trim())
      : ['http://localhost:5173'],
    credentials: true,
  });
  app.useGlobalPipes(createValidationPipe());
  app.enableShutdownHooks();

  await app.listen(config.get<number>('PORT') ?? 3000);
}
await bootstrap();
