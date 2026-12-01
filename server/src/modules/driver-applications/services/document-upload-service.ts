import {
    BadRequestException,
    Injectable,
    Logger,
    ServiceUnavailableException,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import type { DocumentType } from '../../../infrastructures/prisma/generated/client';
import { StorageService } from '../../../infrastructures/storage/storage-service';
import type { UploadedFile } from '../../../shared/types/uploaded-file';
import {
    PLY_MIME_TYPE,
    PLY_PROBLEMS,
    readPlyHeader,
} from '../../../shared/utils/ply-header';
import { sniffFileType as sniff } from '../../../shared/utils/sniff-file-type';
import { DOCUMENT_LABELS } from './application-rules-service';

export const DOCUMENT_UPLOAD_TYPES = Object.keys(
    DOCUMENT_LABELS,
) as DocumentType[];

export const MAX_DOCUMENT_BYTES = 10 * 1024 * 1024;
const DOCUMENT_READ_TTL_SECONDS = 300;

export type DocumentFiles = Partial<Record<DocumentType, UploadedFile[]>>;

export interface PreparedDocument {
    type: DocumentType;
    buffer: Buffer;
    mimeType: string;
    extension: string;
    fileName: string;
}

export interface StoredDocument {
    type: DocumentType;
    storageKey: string;
    fileName: string;
    mimeType: string;
    sizeBytes: number;
}

function safeFileName(original: string, fallback: string): string {
    const base = original.split(/[\\/]/).pop() ?? '';
    const cleaned = base
        .replace(/[^\w.\- ]+/g, '')
        .trim()
        .slice(0, 120);
    return cleaned.length > 0 ? cleaned : fallback;
}

@Injectable()
export class DocumentUploadService {
    private readonly logger = new Logger(DocumentUploadService.name);

    constructor(private readonly storage: StorageService) {}

    async readUrl(
        storageKey: string,
        mimeType: string,
    ): Promise<{ url: string; expiresAt: string }> {
        const signed = await this.storage.createReadUrl(storageKey, {
            expiresInSeconds: DOCUMENT_READ_TTL_SECONDS,
            contentType: mimeType,
        });
        return { url: signed.url, expiresAt: signed.expiresAt.toISOString() };
    }

    prepare(files: DocumentFiles | undefined): PreparedDocument[] {
        const prepared: PreparedDocument[] = [];
        const errors: { path: string; message: string }[] = [];

        for (const type of DOCUMENT_UPLOAD_TYPES) {
            const file = files?.[type]?.[0];
            if (!file) continue;

            if (type === 'vehicle_model') {
                const ply = readPlyHeader(file.buffer);
                if (!ply.ok) {
                    errors.push({
                        path: type,
                        message: PLY_PROBLEMS[ply.reason],
                    });
                    continue;
                }
                prepared.push({
                    type,
                    buffer: file.buffer,
                    mimeType: PLY_MIME_TYPE,
                    extension: 'ply',
                    fileName: safeFileName(
                        file.originalname,
                        'vehicle-model.ply',
                    ),
                });
                continue;
            }

            const detected = file.size > 0 ? sniff(file.buffer) : null;
            if (!detected) {
                errors.push({
                    path: type,
                    message: `${DOCUMENT_LABELS[type]} must be a JPG, PNG, WebP or PDF file`,
                });
                continue;
            }
            prepared.push({
                type,
                buffer: file.buffer,
                ...detected,
                fileName: safeFileName(
                    file.originalname,
                    `${type}.${detected.extension}`,
                ),
            });
        }

        if (errors.length > 0) {
            throw new BadRequestException({
                message: 'Validation failed',
                errors,
            });
        }
        return prepared;
    }

    async store(
        applicationId: string,
        documents: PreparedDocument[],
    ): Promise<StoredDocument[]> {
        const stored: StoredDocument[] = [];
        try {
            for (const document of documents) {
                const storageKey = `driver-applications/${applicationId}/${document.type}-${randomUUID()}.${document.extension}`;
                await this.storage.putObject(
                    storageKey,
                    document.buffer,
                    document.mimeType,
                );
                stored.push({
                    type: document.type,
                    storageKey,
                    fileName: document.fileName,
                    mimeType: document.mimeType,
                    sizeBytes: document.buffer.length,
                });
            }
            return stored;
        } catch (error) {
            this.logger.error(
                `Document upload failed: ${(error as Error).message}`,
            );
            await this.discard(stored);
            throw new ServiceUnavailableException(
                "We couldn't upload your documents. Please try again.",
            );
        }
    }

    async discard(stored: StoredDocument[]): Promise<void> {
        try {
            await this.storage.deleteObjects(
                stored.map((document) => document.storageKey),
            );
        } catch (error) {
            this.logger.warn(
                `Could not remove ${stored.length} orphaned upload(s): ${(error as Error).message}`,
            );
        }
    }
}
