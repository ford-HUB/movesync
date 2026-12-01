import { plainToInstance } from 'class-transformer';
import { IsNotEmpty, IsString, IsUrl, validateSync } from 'class-validator';

class EnvironmentVariables {
    @IsString()
    @IsNotEmpty()
    DATABASE_URL!: string;

    @IsString()
    @IsNotEmpty()
    CLERK_SECRET_KEY!: string;

    @IsUrl({ require_tld: false })
    AWS_ENDPOINT_URL_S3!: string;

    @IsString()
    @IsNotEmpty()
    AWS_REGION!: string;

    @IsString()
    @IsNotEmpty()
    AWS_ACCESS_KEY_ID!: string;

    @IsString()
    @IsNotEmpty()
    AWS_SECRET_ACCESS_KEY!: string;

    @IsString()
    @IsNotEmpty()
    S3_BUCKET!: string;
}

export function validateEnv(config: Record<string, unknown>) {
    const env = plainToInstance(EnvironmentVariables, config);
    const errors = validateSync(env, { skipMissingProperties: false });
    if (errors.length > 0) {
        const missing = errors.map((error) => error.property).join(', ');
        throw new Error(`Invalid environment variables: ${missing}`);
    }
    return config;
}
