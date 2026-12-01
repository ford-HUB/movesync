import {
    CallHandler,
    ExecutionContext,
    Injectable,
    NestInterceptor,
    StreamableFile,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Observable, map } from 'rxjs';
import { RESPONSE_MESSAGE_KEY } from '../decorators/response-message-decorator';
import { SuccessEnvelope } from '../types/api-envelope';

@Injectable()
export class ResponseTransformInterceptor<T> implements NestInterceptor<
    T,
    SuccessEnvelope<T> | StreamableFile
> {
    constructor(private readonly reflector: Reflector) {}

    intercept(
        context: ExecutionContext,
        next: CallHandler<T>,
    ): Observable<SuccessEnvelope<T> | StreamableFile> {
        const message = this.reflector.getAllAndOverride<string | undefined>(
            RESPONSE_MESSAGE_KEY,
            [context.getHandler(), context.getClass()],
        );

        return next.handle().pipe(
            map((data) => {
                if (data instanceof StreamableFile) return data;
                return {
                    ok: true as const,
                    ...(message ? { message } : {}),
                    data: data ?? null,
                };
            }),
        );
    }
}
