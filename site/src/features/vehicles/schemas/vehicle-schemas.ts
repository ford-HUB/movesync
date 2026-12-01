import { z } from "zod";

import { paginated, vehicleTypeSchema } from "@/lib/transit/transit-schemas";

export const VEHICLE_STATUSES = ["active", "inactive", "maintenance"] as const;
export const vehicleStatusSchema = z.enum(VEHICLE_STATUSES);

const routeRef = z.object({ id: z.string(), code: z.string(), name: z.string(), vehicleType: vehicleTypeSchema });

export const vehicleSchema = z.object({
  id: z.string(),
  type: vehicleTypeSchema,
  plateNumber: z.string(),
  make: z.string(),
  model: z.string(),
  year: z.number().nullable(),
  color: z.string().nullable(),
  capacity: z.number(),
  capacityVerified: z.boolean(),
  status: vehicleStatusSchema,
  activeModelId: z.string().nullable(),
  modelAwaitingReview: z.boolean(),
  createdAt: z.string(),
  updatedAt: z.string(),
  driver: z.object({ id: z.string(), fullName: z.string(), phone: z.string().nullable(), email: z.string().nullable() }),
  route: routeRef.nullable(),
});

export const vehicleDetailSchema = vehicleSchema.extend({
  maxCapacity: z.number().nullable(),
  assignments: z.array(
    z.object({
      id: z.string(),
      assignedAt: z.string(),
      unassignedAt: z.string().nullable(),
      route: routeRef,
      assignedBy: z.object({ id: z.string(), fullName: z.string() }),
    }),
  ),
});

export const paginatedVehiclesSchema = paginated(vehicleSchema);

export const MODEL_STATUSES = ["pending_verification", "verified", "invalid", "correction_required"] as const;
export const MODEL_DECISIONS = ["verified", "invalid", "correction_required"] as const;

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

export const modelDecisionSchema = z
  .object({
    status: z.enum(MODEL_DECISIONS),
    reason: z.string().trim().max(500, "Keep the reason under 500 characters"),
  })
  .refine((values) => values.status === "verified" || values.reason.length >= 5, {
    path: ["reason"],
    message: "Give a reason of at least 5 characters",
  });

export const vehicleTypeSettingSchema = z.object({
  vehicleType: vehicleTypeSchema,
  maxCapacity: z.number(),
  baseFareCentavos: z.number(),
  baseKm: z.number(),
  perKmCentavos: z.number(),
  updatedAt: z.string(),
});

export type VehicleStatus = z.infer<typeof vehicleStatusSchema>;
export type Vehicle = z.infer<typeof vehicleSchema>;
export type VehicleDetail = z.infer<typeof vehicleDetailSchema>;
export type VehicleTypeSetting = z.infer<typeof vehicleTypeSettingSchema>;
export type VehicleModelFile = z.infer<typeof vehicleModelFileSchema>;
export type VehicleModelState = z.infer<typeof vehicleModelStateSchema>;
export type ModelDecisionValues = z.infer<typeof modelDecisionSchema>;
export type VehicleFilters = {
  search: string;
  type: z.infer<typeof vehicleTypeSchema> | "all";
  status: VehicleStatus | "all";
  page: number;
};

export const VEHICLE_STATUS_LABELS: Record<VehicleStatus, { label: string; tone: "success" | "muted" | "warning" }> = {
  active: { label: "Active", tone: "success" },
  inactive: { label: "Inactive", tone: "muted" },
  maintenance: { label: "Maintenance", tone: "warning" },
};
