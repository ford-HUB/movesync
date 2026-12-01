import { Expose, Transform } from 'class-transformer';
import { IsIn, IsString, MaxLength, MinLength } from 'class-validator';
import type { SavedPlaceKind } from '../../../infrastructures/prisma/generated/client';
import { LatLngInputDto } from '../../../shared/dto/lat-lng-dto';

export const SAVED_PLACE_KINDS = [
    'home',
    'work',
    'school',
    'other',
] as const satisfies readonly SavedPlaceKind[];

const trimmed = ({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value;

export class SavedPlaceInputDto extends LatLngInputDto {
    @Transform(trimmed)
    @IsString()
    @MinLength(1, { message: 'Enter a label' })
    @MaxLength(40)
    label!: string;

    @IsIn(SAVED_PLACE_KINDS, { message: 'Select a place type' })
    kind!: SavedPlaceKind;

    @Transform(trimmed)
    @IsString()
    @MinLength(2, { message: 'Pick a place' })
    @MaxLength(120)
    name!: string;

    @Transform(trimmed)
    @IsString()
    @MaxLength(120)
    area!: string;
}

export class SavedPlaceDto {
    @Expose() id!: string;
    @Expose() label!: string;
    @Expose() kind!: SavedPlaceKind;
    @Expose() name!: string;
    @Expose() area!: string;
    @Expose() lat!: number;
    @Expose() lng!: number;
}
