import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../infrastructures/prisma/prisma-service';

@Injectable()
export class RideFollowsRepository {
    constructor(private readonly prisma: PrismaService) {}

    upsert(data: {
        commuterId: string;
        tripId: string;
        lat: number | null;
        lng: number | null;
    }) {
        const { commuterId, ...rest } = data;
        return this.prisma.rideFollow.upsert({
            where: { commuterId },
            create: { commuterId, ...rest },
            update: {
                ...rest,
                approachingNotifiedAt: null,
                delayNotifiedAt: null,
            },
        });
    }

    findByCommuter(commuterId: string) {
        return this.prisma.rideFollow.findUnique({
            where: { commuterId },
            include: { trip: { select: { status: true, vehicleId: true } } },
        });
    }

    findByTrip(tripId: string) {
        return this.prisma.rideFollow.findMany({
            where: { tripId },
            include: { commuter: { select: { rideAlerts: true } } },
        });
    }

    remove(commuterId: string) {
        return this.prisma.rideFollow.deleteMany({ where: { commuterId } });
    }

    removeForTrip(tripId: string) {
        return this.prisma.rideFollow.deleteMany({ where: { tripId } });
    }

    markApproaching(id: string, at: Date) {
        return this.prisma.rideFollow.update({
            where: { id },
            data: { approachingNotifiedAt: at },
        });
    }

    markDelayed(id: string, at: Date | null) {
        return this.prisma.rideFollow.update({
            where: { id },
            data: { delayNotifiedAt: at },
        });
    }
}
