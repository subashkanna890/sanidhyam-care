import 'dotenv/config';
import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import cookieParser from 'cookie-parser';
import helmet from 'helmet';
import { AppModule } from './app.module';

async function bootstrap() {
  if (
    process.env.NODE_ENV === 'production' &&
    (!process.env.ADMIN_PASSWORD ||
      process.env.ADMIN_PASSWORD === 'admin123' ||
      process.env.ADMIN_PASSWORD.length < 12)
  ) {
    throw new Error(
      'SECURITY ERROR: Refusing to boot in production with default, empty, or short ADMIN_PASSWORD.',
    );
  }

  const app = await NestFactory.create(AppModule);
  app.getHttpAdapter().getInstance().set('trust proxy', 1);

  app.use(helmet());
  app.use(cookieParser());
  app.setGlobalPrefix('api/v1');

  const webOrigins = (process.env.WEB_URL || 'http://localhost:3000')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);
  app.enableCors({
    origin: Array.from(new Set([...webOrigins, 'http://localhost:3000', 'http://127.0.0.1:3000'])),
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: true,
    }),
  );

  const swaggerConfig = new DocumentBuilder()
    .setTitle('Sanidhyam API')
    .setDescription('Sanidhyam Old-Age Home Care Platform API')
    .setVersion('1.0')
    .addCookieAuth('sanidhyam_access')
    .build();
  const document = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup('api/docs', app, document);

  const port = Number(process.env.PORT || 4000);
  await app.listen(port);
  console.log(`Sanidhyam API listening on http://localhost:${port}/api/v1 (Swagger: /api/docs)`);
}

bootstrap();
