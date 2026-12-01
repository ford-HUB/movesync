import { z } from "zod";

export const VEHICLE_TYPES = ["jeepney", "modern_jeepney", "bus", "uv_express"] as const;
export const OCCUPANCY_STATUSES = ["available", "nearly_full", "full"] as const;
export const TRACKING_STATUSES = ["live", "delayed", "lost"] as const;
export const TRIP_STATUSES = ["active", "completed", "cancelled"] as const;

export const vehicleTypeSchema = z.enum(VEHICLE_TYPES);
export const occupancySchema = z.enum(OCCUPANCY_STATUSES);
export const trackingStatusSchema = z.enum(TRACKING_STATUSES);
export const tripStatusSchema = z.enum(TRIP_STATUSES);
export const latLngSchema = z.object({ lat: z.number(), lng: z.number() });

export const liveVehicleSchema = z.object({
  tripId: z.string(),
  vehicleId: z.string(),
  type: vehicleTypeSchema,
  plateNumber: z.string(),
  capacity: z.number(),
  routeId: z.string(),
  routeCode: z.string(),
  routeName: z.string(),
  destination: z.string(),
  direction: z.string().nullable(),
  driverName: z.string(),
  status: tripStatusSchema,
  occupancy: occupancySchema,
  occupancyCount: z.number().nullable(),
  trackingStatus: trackingStatusSchema,
  offRoute: z.boolean(),
  startedAt: z.string(),
  lastRecordedAt: z.string().nullable(),
  heading: z.number().nullable(),
  speedMps: z.number().nullable(),
  alongMeters: z.number().nullable(),
  nextStopName: z.string().nullable(),
  etaToNextStopSeconds: z.number().nullable(),
  distanceFromQueryMeters: z.number().nullable(),
  etaToQueryStopSeconds: z.number().nullable(),
  queryStopName: z.string().nullable(),
  position: latLngSchema.nullable(),
});

export const stopEtaSchema = z.object({
  stopId: z.string(),
  sequence: z.number(),
  name: z.string(),
  distanceMeters: z.number(),
  etaSeconds: z.number(),
});

export const tripLiveDetailSchema = z.object({
  vehicle: liveVehicleSchema,
  eta: z.object({
    tripId: z.string(),
    vehicleId: z.string(),
    currentStopSequence: z.number().nullable(),
    stops: z.array(stopEtaSchema),
  }),
  traveledPath: z.array(latLngSchema),
  predictedPath: z.array(latLngSchema),
});

export const tripSchema = z.object({
  id: z.string(),
  number: z.number(),
  status: tripStatusSchema,
  startedAt: z.string(),
  endedAt: z.string().nullable(),
  endReason: z.string().nullable(),
  durationSeconds: z.number(),
  distanceMeters: z.number(),
  occupancy: occupancySchema,
  occupancyCount: z.number().nullable(),
  peakOccupancy: occupancySchema,
  trackingStatus: trackingStatusSchema,
  offRoute: z.boolean(),
  vehicle: z.object({
    id: z.string(),
    type: vehicleTypeSchema,
    plateNumber: z.string(),
    capacity: z.number(),
    make: z.string(),
    model: z.string(),
    color: z.string().nullable(),
  }),
  route: z.object({
    id: z.string(),
    code: z.string(),
    name: z.string(),
    origin: z.string(),
    destination: z.string(),
    direction: z.string().nullable(),
  }),
  driver: z.object({ id: z.string(), fullName: z.string() }),
});

export const paginated = <T extends z.ZodType>(item: T) =>
  z.object({
    items: z.array(item),
    page: z.number(),
    pageSize: z.number(),
    total: z.number(),
    totalPages: z.number(),
  });

export type VehicleType = z.infer<typeof vehicleTypeSchema>;
export type Occupancy = z.infer<typeof occupancySchema>;
export type TrackingStatus = z.infer<typeof trackingStatusSchema>;
export type TripStatus = z.infer<typeof tripStatusSchema>;
export type LatLng = z.infer<typeof latLngSchema>;
export type LiveVehicle = z.infer<typeof liveVehicleSchema>;
export type TripLiveDetail = z.infer<typeof tripLiveDetailSchema>;
export type Trip = z.infer<typeof tripSchema>;
