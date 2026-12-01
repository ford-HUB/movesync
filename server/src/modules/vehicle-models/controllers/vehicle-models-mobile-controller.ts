import {
    Controller,
    Get,
    Param,
    ParseUUIDPipe,
    Header,
    Post,
    StreamableFile,
    UploadedFile,
    UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import type { User } from '../../../infrastructures/prisma/generated/client';
import { HTTP_RESPONSE } from '../../../shared/constants/http-response';
import { CurrentUser } from '../../../shared/decorators/current-user-decorator';
import { HttpResponse } from '../../../shared/decorators/http-response-decorator';
import { Roles } from '../../../shared/decorators/roles-decorator';
import type { UploadedFile as UploadedFileType } from '../../../shared/types/uploaded-file';
import { VehicleModelStateDto } from '../dto/vehicle-models-dto';
import { VehicleModelsService } from '../services/vehicle-models-service';

const UPLOAD_LIMIT_BYTES = 10 * 1024 * 1024;

@Controller()
export class VehicleModelsMobileController {
    constructor(private readonly service: VehicleModelsService) {}

    @Roles('driver')
    @Get('drivers/me/vehicle/model')
    @HttpResponse(HTTP_RESPONSE.OK)
    mine(@CurrentUser() driver: User): Promise<VehicleModelStateDto> {
        return this.service.mine(driver);
    }

    @Roles('driver')
    @Post('drivers/me/vehicle/model')
    @UseInterceptors(
        FileInterceptor('model', {
            limits: { fileSize: UPLOAD_LIMIT_BYTES, files: 1 },
        }),
    )
    @HttpResponse(HTTP_RESPONSE.OK, '3D model sent for review')
    upload(
        @CurrentUser() driver: User,
        @UploadedFile() file: UploadedFileType | undefined,
    ): Promise<VehicleModelStateDto> {
        return this.service.upload(driver, file);
    }

    @Roles('commuter', 'driver', 'admin')
    @Get('vehicle-models/:modelId/file')
    @Header('Cache-Control', 'private, max-age=86400, immutable')
    file(
        @Param('modelId', ParseUUIDPipe) modelId: string,
        @CurrentUser() user: User,
    ): Promise<StreamableFile> {
        return this.service.file(modelId, user);
    }
}
