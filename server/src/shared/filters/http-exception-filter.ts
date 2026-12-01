import {
    ArgumentsHost,
    Catch,
    ExceptionFilter,
    HttpException,
    Logger,
} from '@nestjs/common';
import { Response } from 'express';
import { HTTP_RESPONSE } from '../constants/http-response';
import { ErrorEnvelope, FieldError } from '../types/api-envelope';

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
    private readonly logger = new Logger(HttpExceptionFilter.name);

    catch(exception: unknown, host: ArgumentsHost) {
        const response = host.switchToHttp().getResponse<Response>();

        if (!(exception instanceof HttpException)) {
            this.logger.error(exception);
            const { code, message } = HTTP_RESPONSE.INTERNAL_SERVER_ERROR;
            const body: ErrorEnvelope = { ok: false, message };
            response.status(code).json(body);
            return;
        }

        const status = exception.getStatus();
        response.status(status).json(this.toEnvelope(exception));
    }

    private toEnvelope(exception: HttpException): ErrorEnvelope {
        const payload = exception.getResponse();
        if (typeof payload === 'string') return { ok: false, message: payload };

        const { message, errors } = payload as {
            message?: string | string[];
            errors?: FieldError[];
        };
        return {
            ok: false,
            message: Array.isArray(message)
                ? message.join(', ')
                : (message ?? exception.message),
            ...(errors ? { errors } : {}),
        };
    }
}
