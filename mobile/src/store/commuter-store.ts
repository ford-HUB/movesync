import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { appStorage } from '@/lib/storage';

/** Rider choices kept on the device. */
type CommuterState = {
  /** Vehicle picked with "Set as My Ride" (real-time updates + alerts). */
  myRideVehicleId: string | null;
  setMyRide: (vehicleId: string | null) => void;
};

export const useCommuterStore = create<CommuterState>()(
  persist(
    (set) => ({
      myRideVehicleId: null,
      setMyRide: (myRideVehicleId) => set({ myRideVehicleId }),
    }),
    { name: 'movesync.commuter-store', version: 1, storage: createJSONStorage(() => appStorage) }
  )
);
