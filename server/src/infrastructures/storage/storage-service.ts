import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
    DeleteObjectsCommand,
    GetObjectCommand,
    HeadBucketCommand,
    PutObjectCommand,
    S3Client,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';

export interface SignedReadUrl {
    url: string;
    expiresAt: Date;
}

@Injectable()
export class StorageService implements OnApplicationBootstrap {
    private readonly logger = new Logger(StorageService.name);
    readonly client: S3Client;
    readonly bucket: string;

    constructor(config: ConfigService) {
        this.bucket = config.getOrThrow<string>('S3_BUCKET');
        this.client = new S3Client({
            endpoint: config.getOrThrow<string>('AWS_ENDPOINT_URL_S3'),
            region: config.getOrThrow<string>('AWS_REGION'),
            credentials: {
                accessKeyId: config.getOrThrow<string>('AWS_ACCESS_KEY_ID'),
                secretAccessKey: config.getOrThrow<string>(
                    'AWS_SECRET_ACCESS_KEY',
                ),
            },
            forcePathStyle: true,
        });
    }

    async putObject(
        key: string,
        body: Buffer,
        contentType: string,
    ): Promise<void> {
        await this.client.send(
            new PutObjectCommand({
                Bucket: this.bucket,
                Key: key,
                Body: body,
                ContentType: contentType,
                ContentLength: body.length,
            }),
        );
    }

    async getObject(key: string): Promise<Buffer> {
        const result = await this.client.send(
            new GetObjectCommand({ Bucket: this.bucket, Key: key }),
        );
        if (!result.Body) throw new Error(`Object ${key} has no body`);
        return Buffer.from(await result.Body.transformToByteArray());
    }

    async deleteObjects(keys: string[]): Promise<void> {
        if (keys.length === 0) return;
        await this.client.send(
            new DeleteObjectsCommand({
                Bucket: this.bucket,
                Delete: { Objects: keys.map((Key) => ({ Key })), Quiet: true },
            }),
        );
    }

    async createReadUrl(
        key: string,
        options: { expiresInSeconds: number; contentType?: string },
    ): Promise<SignedReadUrl> {
        const url = await getSignedUrl(
            this.client,
            new GetObjectCommand({
                Bucket: this.bucket,
                Key: key,
                ResponseContentDisposition: 'inline',
                ResponseContentType: options.contentType,
                ResponseCacheControl: 'private, no-store',
            }),
            { expiresIn: options.expiresInSeconds },
        );
        return {
            url,
            expiresAt: new Date(Date.now() + options.expiresInSeconds * 1000),
        };
    }

    async onApplicationBootstrap() {
        try {
            await this.client.send(
                new HeadBucketCommand({ Bucket: this.bucket }),
            );
            this.logger.log(`Connected to bucket "${this.bucket}"`);
        } catch (error) {
            this.logger.warn(
                `Bucket "${this.bucket}" is unreachable: ${(error as Error).name}`,
            );
        }
    }
}
