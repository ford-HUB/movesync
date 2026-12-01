import 'dotenv/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../generated/client';

export function requireEnv(name: string): string {
    const value = process.env[name]?.trim();
    if (!value) throw new Error(`Missing environment variable ${name}`);
    return value;
}

export function createSeedPrisma(): PrismaClient {
    return new PrismaClient({
        adapter: new PrismaPg({
            connectionString: requireEnv('DATABASE_URL'),
        }),
    });
}

interface ApiErrorEntry {
    code?: string;
    message?: string;
    longMessage?: string;
    meta?: { paramName?: string };
}

function apiErrorDetails(error: unknown): string[] {
    const entries = (error as { errors?: unknown }).errors;
    if (!Array.isArray(entries)) return [];
    return (entries as ApiErrorEntry[]).map((entry) => {
        const param = entry.meta?.paramName ? ` (${entry.meta.paramName})` : '';
        return `${entry.code ?? 'error'}${param}: ${entry.longMessage ?? entry.message ?? ''}`;
    });
}

export async function runSeeder(
    name: string,
    seed: (prisma: PrismaClient) => Promise<void>,
): Promise<void> {
    const prisma = createSeedPrisma();
    try {
        await seed(prisma);
    } catch (error) {
        console.error(`[${name}] ${(error as Error).message}`);
        for (const detail of apiErrorDetails(error)) {
            console.error(`[${name}]   - ${detail}`);
        }
        process.exitCode = 1;
    } finally {
        await prisma.$disconnect();
    }
}
