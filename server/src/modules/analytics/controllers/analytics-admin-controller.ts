import { Controller, Get, Query } from '@nestjs/common';
import { HTTP_RESPONSE } from '../../../shared/constants/http-response';
import { HttpResponse } from '../../../shared/decorators/http-response-decorator';
import { Roles } from '../../../shared/decorators/roles-decorator';
import {
    AnalyticsRangeQueryDto,
    OverviewDto,
    TripAnalyticsDto,
} from '../dto/analytics-admin-dto';
import { AnalyticsAdminService } from '../services/analytics-admin-service';

@Roles('admin')
@Controller('analytics')
export class AnalyticsAdminController {
    constructor(private readonly service: AnalyticsAdminService) {}

    @Get('overview')
    @HttpResponse(HTTP_RESPONSE.OK)
    overview(): Promise<OverviewDto> {
        return this.service.overview();
    }

    @Get('trips')
    @HttpResponse(HTTP_RESPONSE.OK)
    trips(@Query() query: AnalyticsRangeQueryDto): Promise<TripAnalyticsDto> {
        return this.service.tripAnalytics(query);
    }
}
