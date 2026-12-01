import { Injectable } from '@nestjs/common';
import {
    PlanStatus,
    Prisma,
} from '../../../infrastructures/prisma/generated/client';
import { PrismaService } from '../../../infrastructures/prisma/prisma-service';

export interface PlanFields {
    name: string;
    priceCentavos: number;
    periodMonths: number;
    vehicleLimit: number;
    features: string[];
    highlighted: boolean;
    sortOrder: number;
    status: PlanStatus;
}

export type SubscriptionStateFilter =
    'active' | 'expiring_soon' | 'expired' | 'cancelled';

export interface SubscriptionListFilters {
    search?: string;
    planId?: string;
    state?: SubscriptionStateFilter;
    now: Date;
    expiringBefore: Date;
    skip: number;
    take: number;
}

const subscriptionInclude = {
    plan: true,
    driver: {
        select: {
            id: true,
            fullName: true,
            phone: true,
            email: true,
            vehicle: {
                select: { id: true, plateNumber: true, type: true },
            },
        },
    },
} satisfies Prisma.DriverSubscriptionInclude;

export type SubscriptionRecord = Prisma.DriverSubscriptionGetPayload<{
    include: typeof subscriptionInclude;
}>;

@Injectable()
export class SubscriptionsRepository {
    constructor(private readonly prisma: PrismaService) {}

    listPlans(includeArchived: boolean) {
        return this.prisma.subscriptionPlan.findMany({
            where: includeArchived ? undefined : { status: 'active' },
            orderBy: [{ sortOrder: 'asc' }, { priceCentavos: 'asc' }],
            include: {
                _count: {
                    select: {
                        subscriptions: { where: { status: 'active' } },
                    },
                },
            },
        });
    }

    findPlan(id: string) {
        return this.prisma.subscriptionPlan.findUnique({ where: { id } });
    }

    createPlan(fields: PlanFields) {
        return this.prisma.subscriptionPlan.create({ data: fields });
    }

    updatePlan(id: string, fields: Partial<PlanFields>) {
        return this.prisma.subscriptionPlan.update({
            where: { id },
            data: fields,
        });
    }

    async list(
        filters: SubscriptionListFilters,
    ): Promise<{ items: SubscriptionRecord[]; total: number }> {
        const where: Prisma.DriverSubscriptionWhereInput = {
            planId: filters.planId,
        };
        switch (filters.state) {
            case 'cancelled':
                where.status = 'cancelled';
                break;
            case 'expired':
                where.status = 'active';
                where.endsAt = { lte: filters.now };
                break;
            case 'expiring_soon':
                where.status = 'active';
                where.endsAt = { gt: filters.now, lte: filters.expiringBefore };
                break;
            case 'active':
                where.status = 'active';
                where.endsAt = { gt: filters.expiringBefore };
                break;
        }
        if (filters.search) {
            const contains = {
                contains: filters.search,
                mode: 'insensitive',
            } as const;
            where.OR = [
                { driver: { fullName: contains } },
                { driver: { vehicle: { plateNumber: contains } } },
                { plan: { name: contains } },
            ];
        }
        const [items, total] = await this.prisma.$transaction([
            this.prisma.driverSubscription.findMany({
                where,
                include: subscriptionInclude,
                orderBy: { endsAt: 'asc' },
                skip: filters.skip,
                take: filters.take,
            }),
            this.prisma.driverSubscription.count({ where }),
        ]);
        return { items, total };
    }

    find(id: string): Promise<SubscriptionRecord | null> {
        return this.prisma.driverSubscription.findUnique({
            where: { id },
            include: subscriptionInclude,
        });
    }

    findCurrent(
        driverId: string,
        now: Date,
    ): Promise<SubscriptionRecord | null> {
        return this.prisma.driverSubscription.findFirst({
            where: {
                driverId,
                status: 'active',
                startsAt: { lte: now },
                endsAt: { gt: now },
            },
            include: subscriptionInclude,
            orderBy: { endsAt: 'desc' },
        });
    }

    findLatest(driverId: string): Promise<SubscriptionRecord | null> {
        return this.prisma.driverSubscription.findFirst({
            where: { driverId, status: 'active' },
            include: subscriptionInclude,
            orderBy: { endsAt: 'desc' },
        });
    }

    create(data: {
        driverId: string;
        planId: string;
        startsAt: Date;
        endsAt: Date;
        createdById: string;
    }): Promise<SubscriptionRecord> {
        return this.prisma.driverSubscription.create({
            data,
            include: subscriptionInclude,
        });
    }

    update(
        id: string,
        data: Prisma.DriverSubscriptionUncheckedUpdateInput,
    ): Promise<SubscriptionRecord> {
        return this.prisma.driverSubscription.update({
            where: { id },
            data,
            include: subscriptionInclude,
        });
    }

    driversWithoutSubscription(now: Date) {
        return this.prisma.user.findMany({
            where: {
                role: 'driver',
                status: 'active',
                vehicle: { isNot: null },
                subscriptions: {
                    none: { status: 'active', endsAt: { gt: now } },
                },
            },
            select: {
                id: true,
                fullName: true,
                phone: true,
                email: true,
                vehicle: {
                    select: { id: true, plateNumber: true, type: true },
                },
            },
            orderBy: { fullName: 'asc' },
        });
    }

    dueForExpiryWarning(now: Date, before: Date) {
        return this.prisma.driverSubscription.findMany({
            where: {
                status: 'active',
                expiryWarnedAt: null,
                endsAt: { gt: now, lte: before },
            },
            include: { plan: { select: { name: true } } },
        });
    }

    markWarned(id: string, at: Date) {
        return this.prisma.driverSubscription.update({
            where: { id },
            data: { expiryWarnedAt: at },
        });
    }

    driverExists(driverId: string) {
        return this.prisma.user.findFirst({
            where: { id: driverId, role: 'driver' },
            select: { id: true, vehicle: { select: { id: true } } },
        });
    }
}
