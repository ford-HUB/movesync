import { Injectable } from '@nestjs/common';
import type { SavedPlaceKind } from '../../../infrastructures/prisma/generated/client';
import { PrismaService } from '../../../infrastructures/prisma/prisma-service';

export interface SavedPlaceFields {
    label: string;
    kind: SavedPlaceKind;
    name: string;
    area: string;
    lat: number;
    lng: number;
}

@Injectable()
export class SavedPlacesRepository {
    constructor(private readonly prisma: PrismaService) {}

    list(userId: string) {
        return this.prisma.savedPlace.findMany({
            where: { userId },
            orderBy: { createdAt: 'asc' },
        });
    }

    count(userId: string) {
        return this.prisma.savedPlace.count({ where: { userId } });
    }

    create(userId: string, fields: SavedPlaceFields) {
        return this.prisma.savedPlace.create({ data: { userId, ...fields } });
    }

    async update(userId: string, id: string, fields: SavedPlaceFields) {
        const { count } = await this.prisma.savedPlace.updateMany({
            where: { id, userId },
            data: fields,
        });
        return count === 1
            ? this.prisma.savedPlace.findUnique({ where: { id } })
            : null;
    }

    async remove(userId: string, id: string): Promise<boolean> {
        const { count } = await this.prisma.savedPlace.deleteMany({
            where: { id, userId },
        });
        return count === 1;
    }
}
