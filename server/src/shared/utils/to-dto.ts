import { ClassConstructor, plainToInstance } from 'class-transformer';

export const toDto = <T>(dto: ClassConstructor<T>, data: object): T =>
    plainToInstance(dto, data, { excludeExtraneousValues: true });
