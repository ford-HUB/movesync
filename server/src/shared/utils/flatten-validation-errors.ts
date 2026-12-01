import { ValidationError } from 'class-validator';
import { FieldError } from '../types/api-envelope';

export function flattenValidationErrors(
    errors: ValidationError[],
    parentPath = '',
): FieldError[] {
    return errors.flatMap((error) => {
        const path = parentPath
            ? `${parentPath}.${error.property}`
            : error.property;
        const own = Object.values(error.constraints ?? {}).map((message) => ({
            path,
            message,
        }));
        return [...own, ...flattenValidationErrors(error.children ?? [], path)];
    });
}
