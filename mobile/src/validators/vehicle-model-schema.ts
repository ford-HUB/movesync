import { z } from 'zod';

export const MODEL_STATUSES = ['pending_verification', 'verified', 'invalid', 'correction_required'] as const;

const vehicleModelFileSchema = z.object({
  id: z.string(),
  fileName: z.string(),
  sizeBytes: z.number(),
  status: z.enum(MODEL_STATUSES),
  statusReason: z.string().nullable(),
  uploadedAt: z.string(),
  reviewedAt: z.string().nullable(),
});

export const vehicleModelStateSchema = z.object({
  vehicleId: z.string(),
  active: vehicleModelFileSchema.nullable(),
  submission: vehicleModelFileSchema.nullable(),
});

export type VehicleModelFile = z.infer<typeof vehicleModelFileSchema>;
export type VehicleModelState = z.infer<typeof vehicleModelStateSchema>;
