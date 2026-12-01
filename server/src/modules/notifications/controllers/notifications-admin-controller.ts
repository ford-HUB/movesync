import {
    Controller,
    Get,
    Param,
    ParseUUIDPipe,
    Patch,
    Post,
    Query,
} from '@nestjs/common';
import type { User } from '../../../infrastructures/prisma/generated/client';
import { HTTP_RESPONSE } from '../../../shared/constants/http-response';
import { CurrentUser } from '../../../shared/decorators/current-user-decorator';
import { HttpResponse } from '../../../shared/decorators/http-response-decorator';
import { Roles } from '../../../shared/decorators/roles-decorator';
import {
    ListNotificationsQueryDto,
    NotificationListDto,
} from '../dto/notifications-admin-dto';
import { NotificationsAdminService } from '../services/notifications-admin-service';

@Roles('admin', 'driver', 'commuter')
@Controller('notifications')
export class NotificationsAdminController {
    constructor(private readonly service: NotificationsAdminService) {}

    @Get()
    @HttpResponse(HTTP_RESPONSE.OK)
    list(
        @Query() query: ListNotificationsQueryDto,
        @CurrentUser() admin: User,
    ): Promise<NotificationListDto> {
        return this.service.list(admin, query.limit);
    }

    @Post('read-all')
    @HttpResponse(HTTP_RESPONSE.OK, 'All notifications marked as read')
    markAllRead(
        @Query() query: ListNotificationsQueryDto,
        @CurrentUser() admin: User,
    ): Promise<NotificationListDto> {
        return this.service.markAllRead(admin, query.limit);
    }

    @Patch(':id/read')
    @HttpResponse(HTTP_RESPONSE.OK)
    markRead(
        @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
        @Query() query: ListNotificationsQueryDto,
        @CurrentUser() admin: User,
    ): Promise<NotificationListDto> {
        return this.service.markRead(admin, id, query.limit);
    }
}
