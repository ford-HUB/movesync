import {
    ConflictException,
    Injectable,
    NotFoundException,
    UnprocessableEntityException,
} from '@nestjs/common';
import { Prisma, User } from '../../../infrastructures/prisma/generated/client';
import { toDto } from '../../../shared/utils/to-dto';
import {
    PaginatedSubscriptionsDto,
    PlanDto,
    SubscriptionDriverDto,
    DriverSubscriptionDto,
} from '../dto/subscription-response-dto';
import {
    AssignSubscriptionDto,
    ChangePlanDto,
    CreatePlanDto,
    ListSubscriptionsQueryDto,
    UpdatePlanDto,
} from '../dto/subscriptions-admin-dto';
import { SubscriptionsRepository } from '../repositories/subscriptions-repository';
import {
    DAY_MS,
    EXPIRING_SOON_DAYS,
    SubscriptionsService,
} from './subscriptions-service';

const MANILA_OFFSET = '+08:00';

const addMonths = (date: Date, months: number) => {
    const next = new Date(date);
    next.setUTCMonth(next.getUTCMonth() + months);
    return next;
};

const isPrismaError = (error: unknown, code: string) =>
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === code;

@Injectable()
export class SubscriptionsAdminService {
    constructor(
        private readonly subscriptions: SubscriptionsRepository,
        private readonly domain: SubscriptionsService,
    ) {}

    async plans(includeArchived: boolean): Promise<PlanDto[]> {
        const plans = await this.subscriptions.listPlans(includeArchived);
        return plans.map((plan) =>
            toDto(PlanDto, {
                ...plan,
                activeSubscribers: plan._count.subscriptions,
            }),
        );
    }

    async createPlan(dto: CreatePlanDto): Promise<PlanDto> {
        try {
            const plan = await this.subscriptions.createPlan({
                ...dto,
                status: 'active',
            });
            return toDto(PlanDto, { ...plan, activeSubscribers: 0 });
        } catch (error) {
            if (isPrismaError(error, 'P2002')) {
                throw new ConflictException(
                    'A plan with this name already exists',
                );
            }
            throw error;
        }
    }

    async updatePlan(id: string, dto: UpdatePlanDto): Promise<PlanDto> {
        if (!(await this.subscriptions.findPlan(id))) {
            throw new NotFoundException('Plan not found');
        }
        try {
            await this.subscriptions.updatePlan(id, dto);
        } catch (error) {
            if (isPrismaError(error, 'P2002')) {
                throw new ConflictException(
                    'A plan with this name already exists',
                );
            }
            throw error;
        }
        const plans = await this.plans(true);
        return plans.find((plan) => plan.id === id)!;
    }

    async list(
        query: ListSubscriptionsQueryDto,
    ): Promise<PaginatedSubscriptionsDto> {
        const now = new Date();
        const { items, total } = await this.subscriptions.list({
            search: query.search,
            planId: query.planId,
            state: query.state,
            now,
            expiringBefore: new Date(
                now.getTime() + EXPIRING_SOON_DAYS * DAY_MS,
            ),
            skip: (query.page - 1) * query.pageSize,
            take: query.pageSize,
        });
        return toDto(PaginatedSubscriptionsDto, {
            items: items.map((item) => this.domain.toDto(item, now)),
            page: query.page,
            pageSize: query.pageSize,
            total,
            totalPages: Math.max(1, Math.ceil(total / query.pageSize)),
        });
    }

    async unassignedDrivers(): Promise<SubscriptionDriverDto[]> {
        const drivers = await this.subscriptions.driversWithoutSubscription(
            new Date(),
        );
        return drivers.map((driver) => toDto(SubscriptionDriverDto, driver));
    }

    async assign(
        dto: AssignSubscriptionDto,
        admin: User,
    ): Promise<DriverSubscriptionDto> {
        const driver = await this.subscriptions.driverExists(dto.driverId);
        if (!driver) throw new NotFoundException('Driver not found');
        if (!driver.vehicle) {
            throw new UnprocessableEntityException(
                'Approve the driver registration before assigning a subscription',
            );
        }
        const plan = await this.activePlan(dto.planId);
        if (await this.domain.hasActive(dto.driverId)) {
            throw new ConflictException(
                'This driver already has an active subscription. Renew or change its plan instead.',
            );
        }
        const startsAt = dto.startsOn
            ? new Date(`${dto.startsOn}T00:00:00${MANILA_OFFSET}`)
            : new Date();
        const record = await this.subscriptions.create({
            driverId: dto.driverId,
            planId: plan.id,
            startsAt,
            endsAt: addMonths(startsAt, plan.periodMonths),
            createdById: admin.id,
        });
        return this.domain.toDto(record);
    }

    async renew(id: string): Promise<DriverSubscriptionDto> {
        const record = await this.mustFind(id);
        if (record.status === 'cancelled') {
            throw new ConflictException(
                'A cancelled subscription cannot be renewed',
            );
        }
        const plan = await this.activePlan(record.planId);
        const from = record.endsAt > new Date() ? record.endsAt : new Date();
        const updated = await this.subscriptions.update(id, {
            endsAt: addMonths(from, plan.periodMonths),
            expiryWarnedAt: null,
        });
        return this.domain.toDto(updated);
    }

    async changePlan(
        id: string,
        dto: ChangePlanDto,
    ): Promise<DriverSubscriptionDto> {
        const record = await this.mustFind(id);
        if (record.status === 'cancelled') {
            throw new ConflictException('This subscription was cancelled');
        }
        await this.activePlan(dto.planId);
        return this.domain.toDto(
            await this.subscriptions.update(id, { planId: dto.planId }),
        );
    }

    async cancel(id: string): Promise<DriverSubscriptionDto> {
        const record = await this.mustFind(id);
        if (record.status === 'cancelled') {
            throw new ConflictException(
                'This subscription is already cancelled',
            );
        }
        return this.domain.toDto(
            await this.subscriptions.update(id, {
                status: 'cancelled',
                cancelledAt: new Date(),
            }),
        );
    }

    private async mustFind(id: string) {
        const record = await this.subscriptions.find(id);
        if (!record) throw new NotFoundException('Subscription not found');
        return record;
    }

    private async activePlan(planId: string) {
        const plan = await this.subscriptions.findPlan(planId);
        if (!plan) throw new NotFoundException('Plan not found');
        if (plan.status !== 'active') {
            throw new UnprocessableEntityException('This plan is archived');
        }
        return plan;
    }
}
