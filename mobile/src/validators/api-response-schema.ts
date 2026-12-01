import { z } from 'zod';

export const fieldErrorSchema = z.object({ path: z.string(), message: z.string() });

export const apiEnvelopeSchema = z.discriminatedUnion('ok', [
  z.object({ ok: z.literal(true), message: z.string().optional(), data: z.unknown() }),
  z.object({ ok: z.literal(false), message: z.string(), errors: z.array(fieldErrorSchema).optional() }),
]);
