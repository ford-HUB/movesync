import { z } from "zod";

import { latLngSchema, VEHICLE_TYPES, vehicleTypeSchema } from "@/lib/transit/transit-schemas";

export const ROUTE_STATUSES = ["active", "inactive"] as const;
export const routeStatusSchema = z.enum(ROUTE_STATUSES);

export const routeStopSchema = z.object({
  id: z.string(),
  sequence: z.number(),
  name: z.string(),
  lat: z.number(),
  lng: z.number(),
  distanceAlongMeters: z.number(),
});

export const routeSummarySchema = z.object({
  id: z.string(),
  code: z.string(),
  name: z.string(),
  vehicleType: vehicleTypeSchema,
  origin: z.string(),
  destination: z.string(),
  direction: z.string().nullable(),
  status: routeStatusSchema,
  distanceMeters: z.number(),
  stopCount: z.number(),
  vehicleCount: z.number(),
  createdAt: z.string(),
  updatedAt: z.string(),
});

export const routeDetailSchema = routeSummarySchema.extend({
  stops: z.array(routeStopSchema),
  path: z.array(latLngSchema),
});

export const routeFormSchema = z.object({
  code: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z0-9-]{1,10}$/, "Use 1-10 letters, numbers or dashes (e.g. 04B)"),
  name: z.string().trim().min(3, "Enter the route name").max(100),
  vehicleType: z.enum(VEHICLE_TYPES, { message: "Select a vehicle type" }),
  origin: z.string().trim().min(2, "Enter the origin").max(100),
  destination: z.string().trim().min(2, "Enter the destination").max(100),
  direction: z.string().trim().max(100),
});

export type RouteStatus = z.infer<typeof routeStatusSchema>;
export type RouteStop = z.infer<typeof routeStopSchema>;
export type RouteSummary = z.infer<typeof routeSummarySchema>;
export type RouteDetail = z.infer<typeof routeDetailSchema>;
export type RouteFormValues = z.infer<typeof routeFormSchema>;
export type RouteFilters = { search: string; status: RouteStatus | "all"; vehicleType: z.infer<typeof vehicleTypeSchema> | "all" };
export type StopDraft = { key: string; name: string; lat: number; lng: number };
