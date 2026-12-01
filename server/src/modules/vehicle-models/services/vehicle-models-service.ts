import {
    BadRequestException,
    ConflictException,
    ForbiddenException,
    Injectable,
    Logger,
    NotFoundException,
    ServiceUnavailableException,
    StreamableFile,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import type {
    User,
    VehicleModel,
} from '../../../infrastructures/prisma/generated/client';
import { StorageService } from '../../../infrastructures/storage/storage-service';
import type { UploadedFile } from '../../../shared/types/uploaded-file';
import {
    PLY_MIME_TYPE,
    PLY_PROBLEMS,
    readPlyHeader,
} from '../../../shared/utils/ply-header';
import { toDto } from '../../../shared/utils/to-dto';
import { NotificationsService } from '../../notifications/services/notifications-service';
import { TripsService } from '../../trips/services/trips-service';
import {
    ReviewVehicleModelDto,
    VehicleModelStateDto,
} from '../dto/vehicle-models-dto';
import {
    VehicleModelsRepository,
    type VehicleWithModels,
} from '../repositories/vehicle-models-repository';

export function streamPly(buffer: Buffer): StreamableFile {
    return new StreamableFile(buffer, {
        type: PLY_MIME_TYPE,
        length: buffer.length,
        disposition: 'inline; filename="vehicle-model.ply"',
    });
}

const REVIEW_MESSAGES = {
    verified: {
        title: '3D model approved',
        body: 'Your new 3D model is approved. Commuters now see it on the map.',
    },
    correction_required: {
        title: '3D model needs a correction',
        body: 'An administrator asked you to fix your 3D model',
    },
    invalid: {
        title: '3D model not approved',
        body: 'Your 3D model was not approved',
    },
} as const;

function safeFileName(original: string): string {
    const base = (original.split(/[\\/]/).pop() ?? '')
        .replace(/[^\w.\- ]+/g, '')
        .trim()
        .slice(0, 120);
    return base.length > 0 ? base : 'vehicle-model.ply';
}

@Injectable()
export class VehicleModelsService {
    private readonly logger = new Logger(VehicleModelsService.name);

    constructor(
        private readonly models: VehicleModelsRepository,
        private readonly storage: StorageService,
        private readonly trips: TripsService,
        private readonly notifications: NotificationsService,
    ) {}

    async mine(driver: User): Promise<VehicleModelStateDto> {
        return this.state(await this.driverVehicle(driver));
    }

    async upload(
        driver: User,
        file: UploadedFile | undefined,
    ): Promise<VehicleModelStateDto> {
        const vehicle = await this.driverVehicle(driver);
        if (!file) {
            throw new BadRequestException({
                message: 'Validation failed',
                errors: [{ path: 'model', message: 'Choose a .ply file' }],
            });
        }
        const ply = readPlyHeader(file.buffer);
        if (!ply.ok) {
            throw new BadRequestException({
                message: 'Validation failed',
                errors: [{ path: 'model', message: PLY_PROBLEMS[ply.reason] }],
            });
        }

        const storageKey = `vehicle-models/${vehicle.id}/${randomUUID()}.ply`;
        try {
            await this.storage.putObject(
                storageKey,
                file.buffer,
                PLY_MIME_TYPE,
            );
        } catch (error) {
            this.logger.error(
                `3D model upload failed: ${(error as Error).message}`,
            );
            throw new ServiceUnavailableException(
                "We couldn't upload your 3D model. Please try again.",
            );
        }

        const { removed } = await this.models.replaceSubmission(
            {
                vehicleId: vehicle.id,
                storageKey,
                fileName: safeFileName(file.originalname),
                sizeBytes: file.buffer.length,
            },
            vehicle.activeModelId,
        );
        await this.discard(removed);
        await this.notifications.notifyAdmins({
            type: 'vehicle_model_submitted',
            title: '3D model to review',
            body: `${vehicle.plateNumber} uploaded a new 3D model.`,
            metadata: { vehicleId: vehicle.id },
        });
        return this.mine(driver);
    }

    async forVehicle(vehicleId: string): Promise<VehicleModelStateDto> {
        return this.state(await this.vehicle(vehicleId));
    }

    async review(
        vehicleId: string,
        modelId: string,
        dto: ReviewVehicleModelDto,
        admin: User,
    ): Promise<VehicleModelStateDto> {
        const vehicle = await this.vehicle(vehicleId);
        const reason = dto.status === 'verified' ? null : dto.reason!;
        const reviewed = await this.models.review(
            modelId,
            vehicleId,
            dto.status,
            reason,
            admin.id,
        );
        if (!reviewed) {
            throw new ConflictException(
                'This 3D model is no longer waiting for review. Refresh to see its latest status.',
            );
        }
        if (dto.status === 'verified') this.trips.forgetVehicle(vehicleId);

        const message = REVIEW_MESSAGES[dto.status];
        await this.notifications.notifyUsers([vehicle.driverId], {
            type: 'vehicle_model_reviewed',
            title: message.title,
            body: reason ? `${message.body}: ${reason}` : message.body,
            metadata: { vehicleId, modelId },
        });
        return this.forVehicle(vehicleId);
    }

    async file(modelId: string, user: User): Promise<StreamableFile> {
        const model = await this.models.findModel(modelId);
        if (!model) throw new NotFoundException('3D model not found');
        if (user.role !== 'admin' && !(await this.models.isActive(model.id))) {
            const vehicle = await this.models.findVehicle({
                driverId: user.id,
            });
            if (vehicle?.id !== model.vehicleId) {
                throw new ForbiddenException('This 3D model is not available');
            }
        }
        return streamPly(await this.read(model.storageKey));
    }

    async awaitingReview(): Promise<{ count: number }> {
        return { count: await this.models.countAwaitingReview() };
    }

    private state(vehicle: VehicleWithModels): VehicleModelStateDto {
        const latest = vehicle.latest;
        const submission =
            latest &&
            latest.id !== vehicle.activeModelId &&
            latest.status !== 'verified'
                ? latest
                : null;
        return toDto(VehicleModelStateDto, {
            vehicleId: vehicle.id,
            active: vehicle.activeModel,
            submission,
        });
    }

    private async driverVehicle(driver: User): Promise<VehicleWithModels> {
        const vehicle = await this.models.findVehicle({ driverId: driver.id });
        if (!vehicle) {
            throw new NotFoundException(
                'Your vehicle is not registered yet. Add the 3D model in your registration instead.',
            );
        }
        return vehicle;
    }

    private async vehicle(id: string): Promise<VehicleWithModels> {
        const vehicle = await this.models.findVehicle({ id });
        if (!vehicle) throw new NotFoundException('Vehicle not found');
        return vehicle;
    }

    private async read(storageKey: string): Promise<Buffer> {
        try {
            return await this.storage.getObject(storageKey);
        } catch (error) {
            this.logger.error(
                `3D model download failed: ${(error as Error).message}`,
            );
            throw new ServiceUnavailableException(
                "We couldn't load this 3D model. Please try again.",
            );
        }
    }

    private async discard(models: VehicleModel[]): Promise<void> {
        if (models.length === 0) return;
        try {
            await this.storage.deleteObjects(models.map((m) => m.storageKey));
        } catch (error) {
            this.logger.warn(
                `Could not remove ${models.length} replaced 3D model(s): ${(error as Error).message}`,
            );
        }
    }
}
