import { z } from 'zod';

export const APPLICATION_STATUSES = [
  'pending_review',
  'under_review',
  'correction_requested',
  'approved',
  'rejected',
] as const;

export const APPLICATION_VEHICLE_TYPES = ['jeepney', 'modern_jeepney', 'bus', 'uv_express'] as const;

export const LICENSE_TYPES = ['professional', 'non_professional'] as const;

export const DOCUMENT_TYPES = [
  'profile_photo',
  'drivers_license_front',
  'drivers_license_back',
  'nbi_clearance',
  'or_cr',
  'ltfrb_franchise',
  'insurance',
  'vehicle_photo',
  'vehicle_model',
] as const;

export const DOCUMENT_MAX_BYTES = 10 * 1024 * 1024;

export const DOCUMENT_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'application/octet-stream'] as const;

export const documentFileSchema = z.object({
  uri: z.string().min(1),
  mimeType: z.enum(DOCUMENT_MIME_TYPES, { error: 'Use a JPG, PNG or WebP photo.' }),
  fileName: z.string().min(1),
  fileSize: z.number().max(DOCUMENT_MAX_BYTES, 'Photo must be 10 MB or smaller.').optional(),
  webFile: z.custom<Blob>().optional(),
});

const applicationValuesSchema = z.object({
  fullName: z.string(),
  phone: z.string().nullable(),
  birthDate: z.string().nullable(),
  address: z.string(),
  licenseNumber: z.string(),
  licenseType: z.enum(LICENSE_TYPES),
  licenseExpiry: z.string(),
  vehicleType: z.enum(APPLICATION_VEHICLE_TYPES),
  plateNumber: z.string(),
  vehicleMake: z.string(),
  vehicleModel: z.string(),
  vehicleYear: z.number().nullable(),
  vehicleColor: z.string().nullable(),
  passengerCapacity: z.number(),
  preferredRoute: z.string().nullable(),
});

export const driverApplicationSchema = z.object({
  id: z.string(),
  reference: z.string(),
  status: z.enum(APPLICATION_STATUSES),
  submittedAt: z.string(),
  updatedAt: z.string(),
  decision: z.object({ decidedAt: z.string(), reason: z.string().nullable() }).nullable(),
  corrections: z.array(
    z.object({
      targetType: z.enum(['field', 'document']),
      target: z.string(),
      targetLabel: z.string(),
      reason: z.string(),
      requestedAt: z.string(),
    })
  ),
  documents: z.array(
    z.object({
      type: z.enum(DOCUMENT_TYPES),
      label: z.string(),
      status: z.enum(['pending_verification', 'verified', 'invalid', 'correction_required']),
      uploadedAt: z.string(),
    })
  ),
  values: applicationValuesSchema,
});

export const myDriverApplicationSchema = z.object({
  application: driverApplicationSchema.nullable(),
});
