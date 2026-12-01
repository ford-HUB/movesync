import { NestFactory } from '@nestjs/core';
import { AppModule } from './app-module';
import { configureApp } from './shared/utils/configure-app';

async function bootstrap() {
    const app = await NestFactory.create(AppModule, { rawBody: true });
    configureApp(app);
    await app.listen(process.env.PORT ?? 9000);
}
void bootstrap();
