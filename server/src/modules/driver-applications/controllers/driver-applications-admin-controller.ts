import {
    Body,
    Controller,
    Get,
    Param,
    ParseUUIDPipe,
    Patch,
    Post,
    Put,
    Query,
    StreamableFile,
} from '@nestjs/common';
import type { User } from '../../../infrastructures/prisma/generated/client';
import { HTTP_RESPONSE } from '../../../shared/constants/http-response';
import { CurrentUser } from '../../../shared/decorators/current-user-decorator';
import { HttpResponse } from '../../../shared/decorators/http-response-decorator';
import { Roles } from '../../../shared/decorators/roles-decorator';
import {
    ApplicationEventDto,
    ApproveApplicationDto,
    CreateNoteDto,
    DocumentUrlDto,
    DriverApplicationDetailDto,
    DriverApplicationStatsDto,
    ListDriverApplicationsQueryDto,
    PaginatedDriverApplicationsDto,
    RejectApplicationDto,
    RequestCorrectionsDto,
    UpdateChecklistItemDto,
    UpdateDocumentStatusDto,
} from '../dto/driver-applications-admin-dto';
import { DriverApplicationsAdminService } from '../services/driver-applications-admin-service';

const uuid = new ParseUUIDPipe({ version: '4' });

@Roles('admin')
@Controller('driver-applications')
export class DriverApplicationsAdminController {
    constructor(private readonly service: DriverApplicationsAdminService) {}

    @Get()
    @HttpResponse(HTTP_RESPONSE.OK)
    list(
        @Query() query: ListDriverApplicationsQueryDto,
    ): Promise<PaginatedDriverApplicationsDto> {
        return this.service.list(query);
    }

    @Get('stats')
    @HttpResponse(HTTP_RESPONSE.OK)
    stats(): Promise<DriverApplicationStatsDto> {
        return this.service.stats();
    }

    @Get(':id')
    @HttpResponse(HTTP_RESPONSE.OK)
    detail(@Param('id', uuid) id: string): Promise<DriverApplicationDetailDto> {
        return this.service.detail(id);
    }

    @Get(':id/history')
    @HttpResponse(HTTP_RESPONSE.OK)
    history(@Param('id', uuid) id: string): Promise<ApplicationEventDto[]> {
        return this.service.history(id);
    }

    @Get(':id/documents/:documentId/url')
    @HttpResponse(HTTP_RESPONSE.OK)
    documentUrl(
        @Param('id', uuid) id: string,
        @Param('documentId', uuid) documentId: string,
    ): Promise<DocumentUrlDto> {
        return this.service.documentUrl(id, documentId);
    }

    @Get(':id/documents/:documentId/file')
    documentFile(
        @Param('id', uuid) id: string,
        @Param('documentId', uuid) documentId: string,
    ): Promise<StreamableFile> {
        return this.service.documentFile(id, documentId);
    }

    @Patch(':id/documents/:documentId')
    @HttpResponse(HTTP_RESPONSE.OK, 'Document status updated')
    updateDocumentStatus(
        @Param('id', uuid) id: string,
        @Param('documentId', uuid) documentId: string,
        @Body() dto: UpdateDocumentStatusDto,
        @CurrentUser() admin: User,
    ): Promise<DriverApplicationDetailDto> {
        return this.service.updateDocumentStatus(id, documentId, dto, admin);
    }

    @Put(':id/checklist/:key')
    @HttpResponse(HTTP_RESPONSE.OK, 'Checklist updated')
    updateChecklistItem(
        @Param('id', uuid) id: string,
        @Param('key') key: string,
        @Body() dto: UpdateChecklistItemDto,
        @CurrentUser() admin: User,
    ): Promise<DriverApplicationDetailDto> {
        return this.service.updateChecklistItem(id, key, dto, admin);
    }

    @Post(':id/notes')
    @HttpResponse(HTTP_RESPONSE.CREATED, 'Note added')
    addNote(
        @Param('id', uuid) id: string,
        @Body() dto: CreateNoteDto,
        @CurrentUser() admin: User,
    ): Promise<DriverApplicationDetailDto> {
        return this.service.addNote(id, dto, admin);
    }

    @Post(':id/approve')
    @HttpResponse(HTTP_RESPONSE.OK, 'Application approved')
    approve(
        @Param('id', uuid) id: string,
        @Body() dto: ApproveApplicationDto,
        @CurrentUser() admin: User,
    ): Promise<DriverApplicationDetailDto> {
        return this.service.approve(id, dto, admin);
    }

    @Post(':id/corrections')
    @HttpResponse(HTTP_RESPONSE.OK, 'Corrections requested')
    requestCorrections(
        @Param('id', uuid) id: string,
        @Body() dto: RequestCorrectionsDto,
        @CurrentUser() admin: User,
    ): Promise<DriverApplicationDetailDto> {
        return this.service.requestCorrections(id, dto, admin);
    }

    @Post(':id/reject')
    @HttpResponse(HTTP_RESPONSE.OK, 'Application rejected')
    reject(
        @Param('id', uuid) id: string,
        @Body() dto: RejectApplicationDto,
        @CurrentUser() admin: User,
    ): Promise<DriverApplicationDetailDto> {
        return this.service.reject(id, dto, admin);
    }
}
