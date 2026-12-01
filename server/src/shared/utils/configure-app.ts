import {
    BadRequestException,
    INestApplication,
    ValidationPipe,
    VersioningType,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { HttpExceptionFilter } from '../filters/http-exception-filter';
import { ResponseTransformInterceptor } from '../interceptors/response-transform-interceptor';
import { flattenValidationErrors } from './flatten-validation-errors';

export function corsOrigins(): string[] {
    const raw =
        process.env.NODE_ENV === 'production'
            ? process.env.PRODUCTION_ORIGIN
            : process.env.DEVELOPMENT_ORIGIN;
    return (raw ?? '')
        .split(',')
        .map((origin) => origin.trim())
        .filter(Boolean);
}

export function configureApp(app: INestApplication) {
    app.setGlobalPrefix('api');
    app.enableVersioning({ type: VersioningType.URI, defaultVersion: '1' });
    app.enableCors({ origin: corsOrigins() });
    app.useGlobalPipes(
        new ValidationPipe({
            whitelist: true,
            forbidNonWhitelisted: true,
            transform: true,
            exceptionFactory: (errors) =>
                new BadRequestException({
                    message: 'Validation failed',
                    errors: flattenValidationErrors(errors),
                }),
        }),
    );
    app.useGlobalInterceptors(
        new ResponseTransformInterceptor(app.get(Reflector)),
    );
    app.useGlobalFilters(new HttpExceptionFilter());
    app.enableShutdownHooks();
}
