import { z } from 'zod';

export const serverVehicleTypeSchema = z.enum(['jeepney', 'modern_jeepney', 'bus', 'uv_express']);
export const occupancySchema = z.enum(['available', 'nearly_full', 'full']);
export const trackingStatusSchema = z.enum(['live', 'delayed', 'lost']);
export const tripStatusSchema = z.enum(['active', 'completed', 'cancelled']);
export const latLngSchema = z.object({ lat: z.number(), lng: z.number() });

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
  vehicleType: serverVehicleTypeSchema,
  origin: z.string(),
  destination: z.string(),
  direction: z.string().nullable(),
  status: z.enum(['active', 'inactive']),
  distanceMeters: z.number(),
  stopCount: z.number(),
  vehicleCount: z.number(),
});

export const routeDetailSchema = routeSummarySchema.extend({
  stops: z.array(routeStopSchema),
  path: z.array(latLngSchema),
});

export const networkLineSchema = z.object({
  id: z.string(),
  code: z.string(),
  name: z.string(),
  vehicleType: serverVehicleTypeSchema,
  origin: z.string(),
  destination: z.string(),
  direction: z.string().nullable(),
  distanceMeters: z.number(),
  stops: z.array(routeStopSchema),
  path: z.array(latLngSchema),
});

export const nearbyStopSchema = z.object({
  id: z.string(),
  name: z.string(),
  lat: z.number(),
  lng: z.number(),
  routeId: z.string(),
  routeCode: z.string(),
  routeName: z.string(),
  vehicleType: serverVehicleTypeSchema,
  distanceMeters: z.number(),
});

export const liveVehicleSchema = z.object({
  tripId: z.string(),
  vehicleId: z.string(),
  type: serverVehicleTypeSchema,
  plateNumber: z.string(),
  capacity: z.number(),
  modelId: z.string().nullable().default(null),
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
    type: serverVehicleTypeSchema,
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

export const paginatedTripsSchema = z.object({
  items: z.array(tripSchema),
  page: z.number(),
  pageSize: z.number(),
  total: z.number(),
  totalPages: z.number(),
});

export const driverAssignmentSchema = z.object({
  vehicle: z
    .object({
      id: z.string(),
      type: serverVehicleTypeSchema,
      plateNumber: z.string(),
      make: z.string(),
      model: z.string(),
      year: z.number().nullable(),
      color: z.string().nullable(),
      capacity: z.number(),
      capacityVerified: z.boolean(),
      status: z.enum(['active', 'inactive', 'maintenance']),
      route: z.object({ id: z.string(), code: z.string(), name: z.string() }).nullable(),
    })
    .nullable(),
  route: routeDetailSchema.nullable(),
});

export const mySubscriptionSchema = z.object({
  subscription: z
    .object({
      id: z.string(),
      state: z.enum(['active', 'expiring_soon', 'expired', 'cancelled', 'scheduled']),
      startsAt: z.string(),
      endsAt: z.string(),
      daysLeft: z.number(),
      plan: z.object({ id: z.string(), name: z.string() }),
    })
    .nullable(),
  canStartTrips: z.boolean(),
});

export const savedPlaceServerSchema = z.object({
  id: z.string(),
  label: z.string(),
  kind: z.enum(['home', 'work', 'school', 'other']),
  name: z.string(),
  area: z.string(),
  lat: z.number(),
  lng: z.number(),
});

export const notificationListSchema = z.object({
  unreadCount: z.number(),
  items: z.array(
    z.object({
      id: z.string(),
      type: z.string(),
      title: z.string(),
      body: z.string(),
      readAt: z.string().nullable(),
      createdAt: z.string(),
    })
  ),
});

export const locationAckSchema = z.object({
  accepted: z.number(),
  rejected: z.number(),
  rejections: z.array(z.object({ recordedAt: z.string(), reason: z.string() })),
});

export type ServerLiveVehicle = z.infer<typeof liveVehicleSchema>;
export type TripLiveDetail = z.infer<typeof tripLiveDetailSchema>;
export type NetworkLine = z.infer<typeof networkLineSchema>;
export type RouteDetail = z.infer<typeof routeDetailSchema>;
export type ServerTrip = z.infer<typeof tripSchema>;
export type DriverAssignment = z.infer<typeof driverAssignmentSchema>;
export type MySubscription = z.infer<typeof mySubscriptionSchema>;
