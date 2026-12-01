import { z } from "zod";

const occupancyCounts = z.object({ available: z.number(), nearlyFull: z.number(), full: z.number() });
const kpi = z.object({ value: z.number(), previous: z.number(), changePercent: z.number().nullable() });

export const overviewSchema = z.object({
  totalDrivers: z.number(),
  totalVehicles: z.number(),
  activeRoutes: z.number(),
  activeTrips: z.number(),
  pendingDriverRequests: z.number(),
  pendingVehicleRequests: z.number(),
  correctionRequests: z.number(),
  driversWithoutSubscription: z.number(),
  liveOccupancy: occupancyCounts,
});

export const tripAnalyticsSchema = z.object({
  from: z.string(),
  to: z.string(),
  totalTrips: kpi,
  estimatedPassengers: kpi,
  totalDistanceKm: kpi,
  onTimeRate: kpi,
  tripsByRoute: z.array(z.object({ routeId: z.string(), code: z.string(), name: z.string(), trips: z.number() })),
  occupancyDistribution: occupancyCounts,
});

export type Overview = z.infer<typeof overviewSchema>;
export type TripAnalytics = z.infer<typeof tripAnalyticsSchema>;
export type Kpi = z.infer<typeof kpi>;
export type OccupancyCounts = z.infer<typeof occupancyCounts>;
