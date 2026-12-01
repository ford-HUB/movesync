import {
    CanActivate,
    ExecutionContext,
    Injectable,
    UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ClerkService } from '../../infrastructures/clerk/clerk-service';
import { HTTP_RESPONSE } from '../constants/http-response';
import { IS_PUBLIC_KEY } from '../decorators/public-decorator';
import { AuthenticatedRequest } from '../types/authenticated-request';

@Injectable()
export class ClerkAuthGuard implements CanActivate {
    constructor(
        private readonly reflector: Reflector,
        private readonly clerk: ClerkService,
    ) {}

    async canActivate(context: ExecutionContext): Promise<boolean> {
        const isPublic = this.reflector.getAllAndOverride<boolean>(
            IS_PUBLIC_KEY,
            [context.getHandler(), context.getClass()],
        );
        if (isPublic) return true;

        const request = context
            .switchToHttp()
            .getRequest<AuthenticatedRequest>();
        const token = this.bearerToken(request);
        if (!token) {
            throw new UnauthorizedException(HTTP_RESPONSE.UNAUTHORIZED.message);
        }

        request.auth = await this.clerk.verifySessionToken(token);
        return true;
    }

    private bearerToken(request: AuthenticatedRequest): string | null {
        const [scheme, token] = request.headers.authorization?.split(' ') ?? [];
        return scheme === 'Bearer' && token ? token : null;
    }
}
