import { useAuth } from '@clerk/expo';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { z } from 'zod';

import { useApiToken } from '@/hooks/use-driver-application';
import { notificationKeys } from '@/hooks/use-notifications';
import { useUserLocation } from '@/hooks/use-transit';
import { getTrackingSocket, TRACKING_EVENTS } from '@/lib/tracking-socket';
import { apiRequest } from '@/services/api-client';

const followSchema = z.object({ vehicleId: z.string().nullable(), tripId: z.string().nullable() });
const myRideKey = ['my-ride'] as const;

export function useMyRide() {
  const token = useApiToken();
  const queryClient = useQueryClient();
  const { isLoaded, isSignedIn } = useAuth();
  const signedIn = isLoaded && !!isSignedIn;
  const { data: me } = useUserLocation();

  const query = useQuery({
    queryKey: myRideKey,
    queryFn: async () => followSchema.parse(await apiRequest('/tracking/follow', { token: await token() })),
    enabled: signedIn,
  });

  useEffect(() => {
    if (!signedIn) return;
    const socket = getTrackingSocket();
    if (!socket) return;
    const onNotification = () => void queryClient.invalidateQueries({ queryKey: notificationKeys.all });
    const onTripStatus = (payload: unknown) => {
      if ((payload as { tripId?: unknown }).tripId === query.data?.tripId) {
        void queryClient.invalidateQueries({ queryKey: myRideKey });
      }
    };
    socket.on('notification:created', onNotification);
    socket.on(TRACKING_EVENTS.tripStatusChanged, onTripStatus);
    return () => {
      socket.off('notification:created', onNotification);
      socket.off(TRACKING_EVENTS.tripStatusChanged, onTripStatus);
    };
  }, [signedIn, queryClient, query.data?.tripId]);

  const set = useMutation({
    mutationFn: async (vehicleId: string) =>
      followSchema.parse(
        await apiRequest('/tracking/follow', {
          method: 'PUT',
          body: { vehicleId, ...(me ? { lat: me.lat, lng: me.lng } : {}) },
          token: await token(),
        })
      ),
    onSuccess: (data) => queryClient.setQueryData(myRideKey, data),
  });

  const clear = useMutation({
    mutationFn: async () =>
      followSchema.parse(await apiRequest('/tracking/follow', { method: 'DELETE', token: await token() })),
    onSuccess: (data) => queryClient.setQueryData(myRideKey, data),
  });

  return {
    vehicleId: query.data?.vehicleId ?? null,
    setMyRide: (vehicleId: string | null) => (vehicleId ? set.mutate(vehicleId) : clear.mutate()),
    error: set.error ?? clear.error,
    isPending: set.isPending || clear.isPending,
  };
}
