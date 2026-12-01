import { applyDecorators, HttpCode } from '@nestjs/common';
import { HttpResponseDefinition } from '../constants/http-response';
import { ResponseMessage } from './response-message-decorator';

export const HttpResponse = (
    response: HttpResponseDefinition,
    message: string = response.message,
) => applyDecorators(HttpCode(response.code), ResponseMessage(message));
