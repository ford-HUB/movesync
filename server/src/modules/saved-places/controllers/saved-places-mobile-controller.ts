import {
    Body,
    Controller,
    Delete,
    Get,
    Param,
    ParseUUIDPipe,
    Post,
    Put,
} from '@nestjs/common';
import type { User } from '../../../infrastructures/prisma/generated/client';
import { HTTP_RESPONSE } from '../../../shared/constants/http-response';
import { CurrentUser } from '../../../shared/decorators/current-user-decorator';
import { HttpResponse } from '../../../shared/decorators/http-response-decorator';
import { Roles } from '../../../shared/decorators/roles-decorator';
import {
    SavedPlaceDto,
    SavedPlaceInputDto,
} from '../dto/saved-places-mobile-dto';
import { SavedPlacesMobileService } from '../services/saved-places-mobile-service';

@Roles('commuter')
@Controller('saved-places')
export class SavedPlacesMobileController {
    constructor(private readonly service: SavedPlacesMobileService) {}

    @Get()
    @HttpResponse(HTTP_RESPONSE.OK)
    list(@CurrentUser() user: User): Promise<SavedPlaceDto[]> {
        return this.service.list(user);
    }

    @Post()
    @HttpResponse(HTTP_RESPONSE.CREATED, 'Place saved')
    create(
        @CurrentUser() user: User,
        @Body() dto: SavedPlaceInputDto,
    ): Promise<SavedPlaceDto> {
        return this.service.create(user, dto);
    }

    @Put(':id')
    @HttpResponse(HTTP_RESPONSE.OK, 'Place updated')
    update(
        @CurrentUser() user: User,
        @Param('id', ParseUUIDPipe) id: string,
        @Body() dto: SavedPlaceInputDto,
    ): Promise<SavedPlaceDto> {
        return this.service.update(user, id, dto);
    }

    @Delete(':id')
    @HttpResponse(HTTP_RESPONSE.OK, 'Place removed')
    remove(
        @CurrentUser() user: User,
        @Param('id', ParseUUIDPipe) id: string,
    ): Promise<{ id: string }> {
        return this.service.remove(user, id);
    }
}
