import { z } from 'zod';

export const genderSchema = z.enum(['male', 'female', 'prefer_not_to_say']);

export const registerCommuterInputSchema = z.object({
  fullName: z.string(),
  birthDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  gender: genderSchema,
  phone: z.string().regex(/^\+639\d{9}$/).optional(),
});

export const registerDriverInputSchema = z.object({
  fullName: z.string(),
  birthDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  phone: z.string().regex(/^\+639\d{9}$/),
});

export const registeredUserSchema = z.object({
  id: z.string(),
  role: z.enum(['commuter', 'driver', 'admin']),
  fullName: z.string(),
  email: z.string().nullable(),
  phone: z.string().nullable(),
  birthDate: z.string().nullable(),
  gender: genderSchema.nullable(),
  createdAt: z.string(),
  avatar: z
    .discriminatedUnion('kind', [
      z.object({ kind: z.literal('photo'), url: z.string(), expiresAt: z.string() }),
      z.object({ kind: z.literal('preset'), presetId: z.string() }),
    ])
    .nullable()
    .optional(),
  rideAlerts: z.boolean().optional(),
});

export const ssoSignInResultSchema = z.object({
  registered: z.boolean(),
  user: registeredUserSchema.nullable(),
});
