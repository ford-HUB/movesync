import { Injectable } from '@nestjs/common';
import type { User } from '../../../infrastructures/prisma/generated/client';
import type {
    AccountStatus,
    UserRole,
} from '../../../infrastructures/prisma/generated/client';
import {
    DriverListFilters,
    DriverRecord,
    ProfileChanges,
    UsersRepository,
} from '../repositories/users-repository';

@Injectable()
export class UsersService {
    constructor(private readonly users: UsersRepository) {}

    findByClerkUserId(clerkUserId: string): Promise<User | null> {
        return this.users.findByClerkUserId(clerkUserId);
    }

    updateProfile(id: string, changes: ProfileChanges): Promise<User> {
        return this.users.updateProfile(id, changes);
    }

    listDrivers(filters: DriverListFilters) {
        return this.users.listDrivers(filters);
    }

    findDriver(id: string): Promise<DriverRecord | null> {
        return this.users.findDriver(id);
    }

    updateContact(
        id: string,
        changes: { email?: string; phone?: string },
    ): Promise<User> {
        return this.users.updateContact(id, changes);
    }

    setStatus(id: string, status: AccountStatus): Promise<User> {
        return this.users.setStatus(id, status);
    }

    countByRole(role: UserRole): Promise<number> {
        return this.users.countByRole(role);
    }

    findActiveCommuterIds(): Promise<string[]> {
        return this.users.findActiveCommuterIds();
    }

    findActiveAdminIds(): Promise<string[]> {
        return this.users.findActiveAdminIds();
    }
}
