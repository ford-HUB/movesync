import {
    Injectable,
    NotFoundException,
    UnprocessableEntityException,
} from '@nestjs/common';
import type { User } from '../../../infrastructures/prisma/generated/client';
import { toDto } from '../../../shared/utils/to-dto';
import {
    SavedPlaceDto,
    SavedPlaceInputDto,
} from '../dto/saved-places-mobile-dto';
import { SavedPlacesRepository } from '../repositories/saved-places-repository';

const MAX_SAVED_PLACES = 20;
const NOT_FOUND = 'Saved place not found';

@Injectable()
export class SavedPlacesMobileService {
    constructor(private readonly places: SavedPlacesRepository) {}

    async list(user: User): Promise<SavedPlaceDto[]> {
        const places = await this.places.list(user.id);
        return places.map((place) => toDto(SavedPlaceDto, place));
    }

    async create(user: User, dto: SavedPlaceInputDto): Promise<SavedPlaceDto> {
        if ((await this.places.count(user.id)) >= MAX_SAVED_PLACES) {
            throw new UnprocessableEntityException(
                `You can save up to ${MAX_SAVED_PLACES} places`,
            );
        }
        return toDto(SavedPlaceDto, await this.places.create(user.id, dto));
    }

    async update(
        user: User,
        id: string,
        dto: SavedPlaceInputDto,
    ): Promise<SavedPlaceDto> {
        const place = await this.places.update(user.id, id, dto);
        if (!place) throw new NotFoundException(NOT_FOUND);
        return toDto(SavedPlaceDto, place);
    }

    async remove(user: User, id: string): Promise<{ id: string }> {
        if (!(await this.places.remove(user.id, id))) {
            throw new NotFoundException(NOT_FOUND);
        }
        return { id };
    }
}
