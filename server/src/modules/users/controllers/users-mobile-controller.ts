import {
    Body,
    Controller,
    Delete,
    Get,
    Patch,
    Post,
    UploadedFile,
    UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import type { UploadedFile as UploadedFileType } from '../../../shared/types/uploaded-file';
import { MAX_AVATAR_BYTES } from '../services/user-avatar-service';
import type { User } from '../../../infrastructures/prisma/generated/client';
import { CurrentUser } from '../../../shared/decorators/current-user-decorator';
import { Roles } from '../../../shared/decorators/roles-decorator';
import { HTTP_RESPONSE } from '../../../shared/constants/http-response';
import { CurrentAuth } from '../../../shared/decorators/current-auth-decorator';
import { HttpResponse } from '../../../shared/decorators/http-response-decorator';
import type { ClerkAuth } from '../../../shared/types/authenticated-request';
import {
    RegisterCommuterDto,
    RegisterDriverDto,
    SetAvatarPresetDto,
    SsoSignInResponseDto,
    UpdateProfileDto,
    UserResponseDto,
} from '../dto/users-mobile-dto';
import { UsersMobileService } from '../services/users-mobile-service';

@Controller('users')
export class UsersMobileController {
    constructor(private readonly usersMobileService: UsersMobileService) {}

    @Get('me')
    @HttpResponse(HTTP_RESPONSE.OK)
    me(@CurrentAuth() auth: ClerkAuth): Promise<UserResponseDto> {
        return this.usersMobileService.me(auth.clerkUserId);
    }

    @Patch('me')
    @Roles('commuter', 'driver')
    @HttpResponse(HTTP_RESPONSE.OK, 'Profile updated')
    updateMe(
        @CurrentUser() user: User,
        @Body() dto: UpdateProfileDto,
    ): Promise<UserResponseDto> {
        return this.usersMobileService.updateProfile(user, dto);
    }

    @Post('me/avatar')
    @Roles('commuter', 'driver')
    @UseInterceptors(
        FileInterceptor('avatar', {
            limits: { fileSize: MAX_AVATAR_BYTES, files: 1 },
        }),
    )
    @HttpResponse(HTTP_RESPONSE.OK, 'Profile photo updated')
    uploadAvatar(
        @CurrentUser() user: User,
        @UploadedFile() file: UploadedFileType | undefined,
    ): Promise<UserResponseDto> {
        return this.usersMobileService.uploadAvatar(user, file);
    }

    @Patch('me/avatar')
    @Roles('commuter', 'driver')
    @HttpResponse(HTTP_RESPONSE.OK, 'Avatar updated')
    setAvatarPreset(
        @CurrentUser() user: User,
        @Body() dto: SetAvatarPresetDto,
    ): Promise<UserResponseDto> {
        return this.usersMobileService.setAvatarPreset(user, dto.presetId);
    }

    @Delete('me/avatar')
    @Roles('commuter', 'driver')
    @HttpResponse(HTTP_RESPONSE.OK, 'Avatar removed')
    removeAvatar(@CurrentUser() user: User): Promise<UserResponseDto> {
        return this.usersMobileService.removeAvatar(user);
    }

    @Post('sso-sign-in')
    @HttpResponse(HTTP_RESPONSE.OK, 'Sign-in verified')
    verifySsoSignIn(
        @CurrentAuth() auth: ClerkAuth,
    ): Promise<SsoSignInResponseDto> {
        return this.usersMobileService.verifySsoSignIn(auth);
    }

    @Post('commuters')
    @HttpResponse(HTTP_RESPONSE.CREATED, 'Commuter account created')
    registerCommuter(
        @CurrentAuth() auth: ClerkAuth,
        @Body() dto: RegisterCommuterDto,
    ): Promise<UserResponseDto> {
        return this.usersMobileService.registerCommuter(auth.clerkUserId, dto);
    }

    @Post('drivers')
    @HttpResponse(HTTP_RESPONSE.CREATED, 'Driver account created')
    registerDriver(
        @CurrentAuth() auth: ClerkAuth,
        @Body() dto: RegisterDriverDto,
    ): Promise<UserResponseDto> {
        return this.usersMobileService.registerDriver(auth.clerkUserId, dto);
    }
}
