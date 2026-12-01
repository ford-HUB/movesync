import { z } from "zod";

import { paginated, vehicleTypeSchema } from "@/lib/transit/transit-schemas";

export const SUBSCRIPTION_STATES = ["active", "expiring_soon", "expired", "cancelled", "scheduled"] as const;
export const subscriptionStateSchema = z.enum(SUBSCRIPTION_STATES);

export const planSchema = z.object({
  id: z.string(),
  name: z.string(),
  priceCentavos: z.number(),
  periodMonths: z.number(),
  vehicleLimit: z.number(),
  features: z.array(z.string()),
  highlighted: z.boolean(),
  sortOrder: z.number(),
  status: z.enum(["active", "archived"]),
  activeSubscribers: z.number(),
});

export const subscriptionDriverSchema = z.object({
  id: z.string(),
  fullName: z.string(),
  phone: z.string().nullable(),
  email: z.string().nullable(),
  vehicle: z.object({ id: z.string(), plateNumber: z.string(), type: vehicleTypeSchema }).nullable(),
});

export const driverSubscriptionSchema = z.object({
  id: z.string(),
  status: z.enum(["active", "cancelled"]),
  state: subscriptionStateSchema,
  startsAt: z.string(),
  endsAt: z.string(),
  daysLeft: z.number(),
  cancelledAt: z.string().nullable(),
  plan: z.object({ id: z.string(), name: z.string(), priceCentavos: z.number(), periodMonths: z.number() }),
  driver: subscriptionDriverSchema,
});

export const paginatedSubscriptionsSchema = paginated(driverSubscriptionSchema);

export const planFormSchema = z.object({
  name: z.string().trim().min(2, "Enter the plan name").max(40),
  pricePesos: z.string().regex(/^\d+(\.\d{1,2})?$/, "Enter the monthly price in pesos"),
  periodMonths: z.string().regex(/^(?:[1-9]|1\d|2[0-4])$/, "1 to 24 months"),
  vehicleLimit: z.string().regex(/^[1-9]\d{0,3}$/, "Enter how many vehicles the plan covers"),
  features: z.string().max(1000),
  highlighted: z.boolean(),
});

export type Plan = z.infer<typeof planSchema>;
export type DriverSubscription = z.infer<typeof driverSubscriptionSchema>;
export type SubscriptionDriver = z.infer<typeof subscriptionDriverSchema>;
export type SubscriptionState = z.infer<typeof subscriptionStateSchema>;
export type PlanFormValues = z.infer<typeof planFormSchema>;
export type SubscriptionFilters = { search: string; state: Exclude<SubscriptionState, "scheduled"> | "all"; page: number };

export const SUBSCRIPTION_STATE_LABELS: Record<SubscriptionState, { label: string; tone: "success" | "warning" | "destructive" | "muted" | "info" }> = {
  active: { label: "Active", tone: "success" },
  expiring_soon: { label: "Expiring Soon", tone: "warning" },
  expired: { label: "Expired", tone: "destructive" },
  cancelled: { label: "Cancelled", tone: "muted" },
  scheduled: { label: "Starts later", tone: "info" },
};
