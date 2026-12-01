import {
    CanActivate,
    ExecutionContext,
    ForbiddenException,
    Injectable,
    UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { UserRole } from '../../infrastructures/prisma/generated/client';
import { UsersService } from '../../modules/users/services/users-service';
import { HTTP_RESPONSE } from '../constants/http-response';
import { ROLES_KEY } from '../decorators/roles-decorator';
import { AuthenticatedRequest } from '../types/authenticated-request';

@Injectable()
export class RolesGuard implements CanActivate {
    constructor(
        private readonly reflector: Reflector,
        private readonly users: UsersService,
    ) {}

    async canActivate(context: ExecutionContext): Promise<boolean> {
        const roles = this.reflector.getAllAndOverride<UserRole[] | undefined>(
            ROLES_KEY,
            [context.getHandler(), context.getClass()],
        );
        if (!roles?.length) return true;

        const request = context
            .switchToHttp()
            .getRequest<AuthenticatedRequest>();
        if (!request.auth) {
            throw new UnauthorizedException(HTTP_RESPONSE.UNAUTHORIZED.message);
        }

        const user = await this.users.findByClerkUserId(
            request.auth.clerkUserId,
        );
        if (!user || !roles.includes(user.role)) {
            throw new ForbiddenException(HTTP_RESPONSE.FORBIDDEN.message);
        }
        if (user.status !== 'active') {
            throw new ForbiddenException('This account has been suspended');
        }

        request.user = user;
        return true;
    }
}
