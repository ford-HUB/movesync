import {
    createParamDecorator,
    ExecutionContext,
    UnauthorizedException,
} from '@nestjs/common';
import {
    AuthenticatedRequest,
    ClerkAuth,
} from '../types/authenticated-request';

export const CurrentAuth = createParamDecorator(
    (_data: unknown, context: ExecutionContext): ClerkAuth => {
        const request = context
            .switchToHttp()
            .getRequest<AuthenticatedRequest>();
        if (!request.auth) throw new UnauthorizedException();
        return request.auth;
    },
);
