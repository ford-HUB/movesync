import type { z } from 'zod';

import type { apiEnvelopeSchema, fieldErrorSchema } from '@/validators/api-response-schema';

export type FieldError = z.infer<typeof fieldErrorSchema>;

export type ApiEnvelope = z.infer<typeof apiEnvelopeSchema>;
