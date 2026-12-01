import { Controller, Post, Req, type RawBodyRequest } from '@nestjs/common';
import type { Request } from 'express';
import { HTTP_RESPONSE } from '../../../shared/constants/http-response';
import { HttpResponse } from '../../../shared/decorators/http-response-decorator';
import { Public } from '../../../shared/decorators/public-decorator';
import { ClerkWebhooksService } from '../services/clerk-webhooks-service';

@Public()
@Controller('webhooks/clerk')
export class ClerkWebhooksController {
    constructor(private readonly service: ClerkWebhooksService) {}

    @Post()
    @HttpResponse(HTTP_RESPONSE.OK, 'Webhook received')
    receive(@Req() request: RawBodyRequest<Request>) {
        return this.service.handle({
            url: `${request.protocol}://${request.get('host') ?? 'localhost'}${request.originalUrl}`,
            headers: request.headers,
            rawBody: request.rawBody,
        });
    }
}
