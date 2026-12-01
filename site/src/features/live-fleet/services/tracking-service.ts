import { z } from "zod";

import { apiRequest } from "@/lib/api/api-client";
import { liveVehicleSchema, tripLiveDetailSchema } from "@/lib/transit/transit-schemas";

export const trackingService = {
  fleet: () => apiRequest(z.array(liveVehicleSchema), { method: "GET", url: "/tracking/fleet" }),
  trip: (tripId: string) => apiRequest(tripLiveDetailSchema, { method: "GET", url: `/tracking/trips/${tripId}` }),
};
