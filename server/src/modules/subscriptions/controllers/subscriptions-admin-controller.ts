import {
    Body,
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
    DriverSubscriptionDto,
    PaginatedSubscriptionsDto,
    PlanDto,
    SubscriptionDriverDto,
} from '../dto/subscription-response-dto';
import {
    AssignSubscriptionDto,
    ChangePlanDto,
    CreatePlanDto,
    ListPlansQueryDto,
    ListSubscriptionsQueryDto,
    UpdatePlanDto,
} from '../dto/subscriptions-admin-dto';
import { SubscriptionsAdminService } from '../services/subscriptions-admin-service';

@Roles('admin')
@Controller()
export class SubscriptionsAdminController {
    constructor(private readonly service: SubscriptionsAdminService) {}

    @Get('subscription-plans')
    @HttpResponse(HTTP_RESPONSE.OK)
    plans(@Query() query: ListPlansQueryDto): Promise<PlanDto[]> {
        return this.service.plans(query.includeArchived);
    }

    @Post('subscription-plans')
    @HttpResponse(HTTP_RESPONSE.CREATED, 'Plan created')
    createPlan(@Body() dto: CreatePlanDto): Promise<PlanDto> {
        return this.service.createPlan(dto);
    }

    @Patch('subscription-plans/:id')
    @HttpResponse(HTTP_RESPONSE.OK, 'Plan updated')
    updatePlan(
        @Param('id', ParseUUIDPipe) id: string,
        @Body() dto: UpdatePlanDto,
    ): Promise<PlanDto> {
        return this.service.updatePlan(id, dto);
    }

    @Get('driver-subscriptions')
    @HttpResponse(HTTP_RESPONSE.OK)
    list(
        @Query() query: ListSubscriptionsQueryDto,
    ): Promise<PaginatedSubscriptionsDto> {
        return this.service.list(query);
    }

    @Get('driver-subscriptions/unassigned-drivers')
    @HttpResponse(HTTP_RESPONSE.OK)
    unassigned(): Promise<SubscriptionDriverDto[]> {
        return this.service.unassignedDrivers();
    }

    @Post('driver-subscriptions')
    @HttpResponse(HTTP_RESPONSE.CREATED, 'Subscription assigned')
    assign(
        @Body() dto: AssignSubscriptionDto,
        @CurrentUser() admin: User,
    ): Promise<DriverSubscriptionDto> {
        return this.service.assign(dto, admin);
    }

    @Post('driver-subscriptions/:id/renew')
    @HttpResponse(HTTP_RESPONSE.OK, 'Subscription renewed')
    renew(
        @Param('id', ParseUUIDPipe) id: string,
    ): Promise<DriverSubscriptionDto> {
        return this.service.renew(id);
    }

    @Patch('driver-subscriptions/:id/plan')
    @HttpResponse(HTTP_RESPONSE.OK, 'Plan changed')
    changePlan(
        @Param('id', ParseUUIDPipe) id: string,
        @Body() dto: ChangePlanDto,
    ): Promise<DriverSubscriptionDto> {
        return this.service.changePlan(id, dto);
    }

    @Post('driver-subscriptions/:id/cancel')
    @HttpResponse(HTTP_RESPONSE.OK, 'Subscription cancelled')
    cancel(
        @Param('id', ParseUUIDPipe) id: string,
    ): Promise<DriverSubscriptionDto> {
        return this.service.cancel(id);
    }
}
