import { HttpStatus } from '@nestjs/common';

export interface HttpResponseDefinition {
    code: HttpStatus;
    message: string;
}

export const HTTP_RESPONSE = {
    OK: { code: HttpStatus.OK, message: 'Request successful' },
    CREATED: { code: HttpStatus.CREATED, message: 'Created successfully' },
    ACCEPTED: { code: HttpStatus.ACCEPTED, message: 'Request accepted' },
    NO_CONTENT: { code: HttpStatus.NO_CONTENT, message: 'No content' },

    BAD_REQUEST: { code: HttpStatus.BAD_REQUEST, message: 'Bad request' },
    UNAUTHORIZED: {
        code: HttpStatus.UNAUTHORIZED,
        message: 'Please sign in to continue',
    },
    FORBIDDEN: {
        code: HttpStatus.FORBIDDEN,
        message: 'You are not allowed to do this',
    },
    NOT_FOUND: { code: HttpStatus.NOT_FOUND, message: 'Resource not found' },
    CONFLICT: { code: HttpStatus.CONFLICT, message: 'Resource already exists' },
    UNPROCESSABLE_ENTITY: {
        code: HttpStatus.UNPROCESSABLE_ENTITY,
        message: 'Unable to process the request',
    },
    TOO_MANY_REQUESTS: {
        code: HttpStatus.TOO_MANY_REQUESTS,
        message: 'Too many requests, please try again later',
    },

    INTERNAL_SERVER_ERROR: {
        code: HttpStatus.INTERNAL_SERVER_ERROR,
        message: 'Something went wrong, please try again',
    },
    SERVICE_UNAVAILABLE: {
        code: HttpStatus.SERVICE_UNAVAILABLE,
        message: 'Service is temporarily unavailable',
    },
} as const satisfies Record<string, HttpResponseDefinition>;
