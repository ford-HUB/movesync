import { Expose } from 'class-transformer';
import { IsLatitude, IsLongitude } from 'class-validator';

export class LatLngInputDto {
    @IsLatitude({ message: 'lat must be a valid latitude' })
    lat!: number;

    @IsLongitude({ message: 'lng must be a valid longitude' })
    lng!: number;
}

export class LatLngDto {
    @Expose()
    lat!: number;

    @Expose()
    lng!: number;
}
