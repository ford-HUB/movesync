import { apiRequest } from '@/services/api-client';
import {
  driverAssignmentSchema,
  locationAckSchema,
  mySubscriptionSchema,
  paginatedTripsSchema,
  tripSchema,
} from '@/validators/live-schema';

export type LocationPoint = {
  lat: number;
  lng: number;
  accuracy?: number;
  speed?: number;
  heading?: number;
  recordedAt: string;
};

export const driverService = {
  getAssignment: async (token: string) => driverAssignmentSchema.parse(await apiRequest('/drivers/me/assignment', { token })),
  getSubscription: async (token: string) => mySubscriptionSchema.parse(await apiRequest('/drivers/me/subscription', { token })),
  getActiveTrip: async (token: string) => {
    const data = await apiRequest('/trips/active', { token });
    return data === null || data === undefined ? null : tripSchema.parse(data);
  },
  getTripHistory: async (token: string) => paginatedTripsSchema.parse(await apiRequest('/trips/mine?pageSize=50', { token })),
  getTrip: async (token: string, id: string) => tripSchema.parse(await apiRequest(`/trips/${id}`, { token })),
  startTrip: async (token: string) => tripSchema.parse(await apiRequest('/trips', { method: 'POST', token })),
  updateOccupancy: async (token: string, tripId: string, body: { status: string; count?: number }) =>
    tripSchema.parse(await apiRequest(`/trips/${tripId}/occupancy`, { method: 'POST', body, token })),
  endTrip: async (token: string, tripId: string, body: { finalOccupancy?: string; finalCount?: number }) =>
    tripSchema.parse(await apiRequest(`/trips/${tripId}/end`, { method: 'POST', body, token })),
  sendLocations: async (token: string, tripId: string, points: LocationPoint[]) =>
    locationAckSchema.parse(await apiRequest('/tracking/locations', { method: 'POST', body: { tripId, points }, token })),
};
