import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { appStorage } from '@/lib/storage';
import type { Place, TripEndpoint } from '@/types/transit';

export type TripField = 'from' | 'to';
export type RecentTrip = { from: TripEndpoint; to: TripEndpoint };

const MAX_RECENT = 4;

const endpointKey = (e: TripEndpoint) => (e === 'current' ? 'current' : e.id);
const sameTrip = (a: RecentTrip, b: RecentTrip) =>
  endpointKey(a.from) === endpointKey(b.from) && endpointKey(a.to) === endpointKey(b.to);

/** The trip being planned (shared by Routes, place search, map picker and results) + recent trips. */
type TripPlanState = {
  from: TripEndpoint;
  to: TripEndpoint | null;
  recent: RecentTrip[];
  setEndpoint: (field: TripField, endpoint: TripEndpoint) => void;
  setTrip: (trip: RecentTrip) => void;
  swap: () => void;
  addRecent: (trip: RecentTrip) => void;
  clearRecent: () => void;
};

export const useTripPlanStore = create<TripPlanState>()(
  persist(
    (set) => ({
      from: 'current',
      to: null,
      recent: [],
      setEndpoint: (field, endpoint) => set({ [field]: endpoint }),
      setTrip: ({ from, to }) => set({ from, to }),
      swap: () => set((s) => (s.to ? { from: s.to, to: s.from } : s)),
      addRecent: (trip) =>
        set((s) => ({ recent: [trip, ...s.recent.filter((r) => !sameTrip(r, trip))].slice(0, MAX_RECENT) })),
      clearRecent: () => set({ recent: [] }),
    }),
    {
      name: 'movesync.trip-plan-store',
      version: 1,
      storage: createJSONStorage(() => appStorage),
      partialize: (s) => ({ recent: s.recent }),
    }
  )
);

export const isPlace = (e: TripEndpoint | null): e is Place => !!e && e !== 'current';
