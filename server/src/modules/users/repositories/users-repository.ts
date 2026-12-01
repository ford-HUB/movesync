import { ConflictException, Injectable } from '@nestjs/common';
import {
    AccountStatus,
    Prisma,
    User,
    UserRole,
} from '../../../infrastructures/prisma/generated/client';
import { PrismaService } from '../../../infrastructures/prisma/prisma-service';

export type ProfileInput = Pick<
    User,
    'clerkUserId' | 'fullName' | 'email' | 'phone' | 'birthDate' | 'gender'
>;

export type ProfileChanges = Partial<
    Pick<User, 'fullName' | 'phone' | 'birthDate' | 'gender' | 'rideAlerts'>
>;

export interface DriverListFilters {
    search?: string;
    status?: AccountStatus;
    skip: number;
    take: number;
}

const driverInclude = {
    vehicle: {
        select: {
            id: true,
            type: true,
            plateNumber: true,
            status: true,
            capacity: true,
            route: { select: { id: true, code: true, name: true } },
        },
    },
    driverApplications: {
        orderBy: { submittedAt: 'desc' },
        take: 1,
        select: { id: true, number: true, status: true, submittedAt: true },
    },
} satisfies Prisma.UserInclude;

export type DriverRecord = Prisma.UserGetPayload<{
    include: typeof driverInclude;
}>;

const CONTACT_CONFLICT = 'This email or phone number is already registered';

const isUniqueViolation = (error: unknown) =>
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === 'P2002';

@Injectable()
export class UsersRepository {
    constructor(private readonly prisma: PrismaService) {}

    findByClerkUserId(clerkUserId: string): Promise<User | null> {
        return this.prisma.user.findUnique({ where: { clerkUserId } });
    }

    async upsertProfile(
        role: Extract<UserRole, 'commuter' | 'driver'>,
        input: ProfileInput,
    ): Promise<User> {
        const { clerkUserId, ...profile } = input;
        try {
            return await this.prisma.user.upsert({
                where: { clerkUserId },
                create: { clerkUserId, role, ...profile },
                update: profile,
            });
        } catch (error) {
            if (isUniqueViolation(error)) {
                throw new ConflictException(CONTACT_CONFLICT);
            }
            throw error;
        }
    }

    async updateProfile(id: string, changes: ProfileChanges): Promise<User> {
        try {
            return await this.prisma.user.update({
                where: { id },
                data: changes,
            });
        } catch (error) {
            if (isUniqueViolation(error)) {
                throw new ConflictException(CONTACT_CONFLICT);
            }
            throw error;
        }
    }

    async listDrivers(
        filters: DriverListFilters,
    ): Promise<{ items: DriverRecord[]; total: number }> {
        const where: Prisma.UserWhereInput = {
            role: 'driver',
            status: filters.status,
        };
        if (filters.search) {
            const contains = {
                contains: filters.search,
                mode: 'insensitive',
            } as const;
            where.OR = [
                { fullName: contains },
                { email: contains },
                { phone: contains },
                { vehicle: { plateNumber: contains } },
            ];
        }
        const [items, total] = await this.prisma.$transaction([
            this.prisma.user.findMany({
                where,
                include: driverInclude,
                orderBy: { createdAt: 'desc' },
                skip: filters.skip,
                take: filters.take,
            }),
            this.prisma.user.count({ where }),
        ]);
        return { items, total };
    }

    findDriver(id: string): Promise<DriverRecord | null> {
        return this.prisma.user.findFirst({
            where: { id, role: 'driver' },
            include: driverInclude,
        });
    }

    async updateContact(
        id: string,
        changes: { email?: string; phone?: string },
    ): Promise<User> {
        try {
            return await this.prisma.user.update({
                where: { id },
                data: changes,
            });
        } catch (error) {
            if (isUniqueViolation(error)) {
                throw new ConflictException(CONTACT_CONFLICT);
            }
            throw error;
        }
    }

    setAvatar(
        id: string,
        avatar: { avatarKey: string | null; avatarPresetId: string | null },
    ): Promise<User> {
        return this.prisma.user.update({ where: { id }, data: avatar });
    }

    setStatus(id: string, status: AccountStatus): Promise<User> {
        return this.prisma.user.update({ where: { id }, data: { status } });
    }

    countByRole(role: UserRole): Promise<number> {
        return this.prisma.user.count({ where: { role } });
    }

    async findActiveCommuterIds(): Promise<string[]> {
        const commuters = await this.prisma.user.findMany({
            where: { role: 'commuter', status: 'active' },
            select: { id: true },
        });
        return commuters.map((commuter) => commuter.id);
    }

    async findActiveAdminIds(): Promise<string[]> {
        const admins = await this.prisma.user.findMany({
            where: { role: 'admin', status: 'active' },
            select: { id: true },
        });
        return admins.map((admin) => admin.id);
    }
}
