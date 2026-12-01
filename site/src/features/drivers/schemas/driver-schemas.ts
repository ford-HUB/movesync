import { z } from "zod";

import { driverSubscriptionSchema } from "@/features/subscriptions/schemas/subscription-schemas";
import { paginated, tripSchema, vehicleTypeSchema } from "@/lib/transit/transit-schemas";

export const accountStatusSchema = z.enum(["active", "suspended"]);

export const driverListItemSchema = z.object({
  id: z.string(),
  fullName: z.string(),
  email: z.string().nullable(),
  phone: z.string().nullable(),
  status: accountStatusSchema,
  createdAt: z.string(),
  onTrip: z.boolean(),
  vehicle: z
    .object({
      id: z.string(),
      type: vehicleTypeSchema,
      plateNumber: z.string(),
      status: z.enum(["active", "inactive", "maintenance"]),
      capacity: z.number(),
      route: z.object({ id: z.string(), code: z.string(), name: z.string() }).nullable(),
    })
    .nullable(),
  application: z
    .object({
      id: z.string(),
      number: z.number(),
      status: z.enum(["pending_review", "under_review", "correction_requested", "approved", "rejected"]),
      submittedAt: z.string(),
    })
    .nullable(),
});

export const driverDetailSchema = driverListItemSchema.extend({
  birthDate: z.string().nullable(),
  subscription: driverSubscriptionSchema.nullable(),
  recentTrips: z.array(tripSchema),
  totalTrips: z.number(),
});

export const paginatedDriversSchema = paginated(driverListItemSchema);

export type AccountStatus = z.infer<typeof accountStatusSchema>;
export type DriverListItem = z.infer<typeof driverListItemSchema>;
export type DriverDetail = z.infer<typeof driverDetailSchema>;
export type DriverFilters = { search: string; status: AccountStatus | "all"; page: number };
