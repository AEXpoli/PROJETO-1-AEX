import 'reflect-metadata';
import { loadApiEnv } from './load-env';
import { NestFactory } from '@nestjs/core';
import { portSchema } from '@aex/validation';
import { AppModule } from './app.module';

async function bootstrap(): Promise<void> {
  loadApiEnv();
  const port = portSchema.parse(process.env.PORT ?? 3002);
  const app = await NestFactory.create(AppModule);
  app.enableShutdownHooks();
  // Na Vercel (Services), as rotas chegam com o prefixo do rewrite (/api/...).
  const prefix = process.env.API_PREFIX?.trim().replace(/^\/+|\/+$/g, '');
  if (prefix) app.setGlobalPrefix(prefix);
  await app.listen(port, '0.0.0.0');
}

bootstrap().catch((error: unknown) => {
  console.error('Não foi possível iniciar a API.', error instanceof Error ? error.message : '');
  process.exitCode = 1;
});
