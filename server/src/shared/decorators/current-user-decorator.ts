import {
    createParamDecorator,
    ExecutionContext,
    ForbiddenException,
} from '@nestjs/common';
import type { User } from '../../infrastructures/prisma/generated/client';
import { AuthenticatedRequest } from '../types/authenticated-request';

export const CurrentUser = createParamDecorator(
    (_data: unknown, context: ExecutionContext): User => {
        const request = context
            .switchToHttp()
            .getRequest<AuthenticatedRequest>();
        if (!request.user) throw new ForbiddenException();
        return request.user;
    },
);
