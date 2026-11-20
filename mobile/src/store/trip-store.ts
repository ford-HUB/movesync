import { create } from 'zustand';

import type { OccupancyStatus } from '@/types/transit';

/** Driver's active trip (client state until trips are tracked by the server). */
export type ActiveTrip = {
  startedAt: number;
  occupancy: OccupancyStatus;
  occupancyCount: number;
};

export type CompletedTrip = ActiveTrip & { endedAt: number };

type TripState = {
  activeTrip: ActiveTrip | null;
  lastCompletedTrip: CompletedTrip | null;
  startTrip: () => void;
  updateOccupancy: (occupancy: OccupancyStatus, capacity: number) => void;
  endTrip: () => void;
};

/** Mock seat count shown for each status on a 24-seat jeepney. */
function mockCount(occupancy: OccupancyStatus, capacity: number) {
  if (occupancy === 'full') return capacity;
  if (occupancy === 'nearly_full') return Math.round(capacity * 0.85);
  return Math.round(capacity / 3);
}

export const useTripStore = create<TripState>()((set, get) => ({
  activeTrip: null,
  lastCompletedTrip: null,
  startTrip: () =>
    set({ activeTrip: { startedAt: Date.now(), occupancy: 'available', occupancyCount: 8 } }),
  updateOccupancy: (occupancy, capacity) =>
    set((s) =>
      s.activeTrip
        ? { activeTrip: { ...s.activeTrip, occupancy, occupancyCount: mockCount(occupancy, capacity) } }
        : s
    ),
  endTrip: () => {
    const trip = get().activeTrip;
    if (!trip) return;
    set({ activeTrip: null, lastCompletedTrip: { ...trip, endedAt: Date.now() } });
  },
}));
