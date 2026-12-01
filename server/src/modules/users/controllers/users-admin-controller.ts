import { Body, Controller, Get, Patch } from '@nestjs/common';
import type { User } from '../../../infrastructures/prisma/generated/client';
import { HTTP_RESPONSE } from '../../../shared/constants/http-response';
import { CurrentUser } from '../../../shared/decorators/current-user-decorator';
import { HttpResponse } from '../../../shared/decorators/http-response-decorator';
import { Roles } from '../../../shared/decorators/roles-decorator';
import { toDto } from '../../../shared/utils/to-dto';
import {
    AdminProfileResponseDto,
    UpdateAdminProfileDto,
} from '../dto/users-admin-dto';
import { UsersService } from '../services/users-service';

@Roles('admin')
@Controller('admins')
export class UsersAdminController {
    constructor(private readonly users: UsersService) {}

    @Patch('me')
    @HttpResponse(HTTP_RESPONSE.OK, 'Profile updated')
    async updateMe(
        @CurrentUser() user: User,
        @Body() dto: UpdateAdminProfileDto,
    ): Promise<AdminProfileResponseDto> {
        return toDto(
            AdminProfileResponseDto,
            await this.users.updateProfile(user.id, { fullName: dto.fullName }),
        );
    }

    @Get('me')
    @HttpResponse(HTTP_RESPONSE.OK, 'Administrator verified')
    me(@CurrentUser() user: User): AdminProfileResponseDto {
        return toDto(AdminProfileResponseDto, user);
    }
}
