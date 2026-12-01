import {
    Body,
    Controller,
    Get,
    Param,
    Post,
    Put,
    UploadedFiles,
    UseInterceptors,
} from '@nestjs/common';
import { FileFieldsInterceptor } from '@nestjs/platform-express';
import type { User } from '../../../infrastructures/prisma/generated/client';
import { HTTP_RESPONSE } from '../../../shared/constants/http-response';
import { CurrentUser } from '../../../shared/decorators/current-user-decorator';
import { HttpResponse } from '../../../shared/decorators/http-response-decorator';
import { Roles } from '../../../shared/decorators/roles-decorator';
import { DocumentUrlDto } from '../dto/driver-applications-admin-dto';
import {
    DocumentTypeParamDto,
    MyDriverApplicationDto,
    ResubmitDriverApplicationDto,
    SubmitDriverApplicationDto,
} from '../dto/driver-applications-mobile-dto';
import {
    DOCUMENT_UPLOAD_TYPES,
    MAX_DOCUMENT_BYTES,
    type DocumentFiles,
} from '../services/document-upload-service';
import { DriverApplicationsMobileService } from '../services/driver-applications-mobile-service';

const documentUploads = () =>
    FileFieldsInterceptor(
        DOCUMENT_UPLOAD_TYPES.map((name) => ({ name, maxCount: 1 })),
        {
            limits: {
                fileSize: MAX_DOCUMENT_BYTES,
                files: DOCUMENT_UPLOAD_TYPES.length,
                fields: 30,
                fieldSize: 10 * 1024,
            },
        },
    );

@Roles('driver')
@Controller('drivers/me/application')
export class DriverApplicationsMobileController {
    constructor(private readonly service: DriverApplicationsMobileService) {}

    @Get()
    @HttpResponse(HTTP_RESPONSE.OK)
    mine(@CurrentUser() driver: User): Promise<MyDriverApplicationDto> {
        return this.service.mine(driver);
    }

    @Get('documents/:type/url')
    @HttpResponse(HTTP_RESPONSE.OK)
    documentUrl(
        @CurrentUser() driver: User,
        @Param() params: DocumentTypeParamDto,
    ): Promise<DocumentUrlDto> {
        return this.service.documentUrl(driver, params.type);
    }

    @Post()
    @UseInterceptors(documentUploads())
    @HttpResponse(HTTP_RESPONSE.CREATED, 'Application submitted')
    submit(
        @CurrentUser() driver: User,
        @Body() dto: SubmitDriverApplicationDto,
        @UploadedFiles() files: DocumentFiles | undefined,
    ): Promise<MyDriverApplicationDto> {
        return this.service.submit(driver, dto, files);
    }

    @Put()
    @UseInterceptors(documentUploads())
    @HttpResponse(HTTP_RESPONSE.OK, 'Corrections submitted')
    resubmit(
        @CurrentUser() driver: User,
        @Body() dto: ResubmitDriverApplicationDto,
        @UploadedFiles() files: DocumentFiles | undefined,
    ): Promise<MyDriverApplicationDto> {
        return this.service.resubmit(driver, dto, files);
    }
}
