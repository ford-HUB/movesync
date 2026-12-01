import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { appStorage } from '@/lib/storage';

type SettingsState = {
  locationServices: boolean;
  setLocationServices: (on: boolean) => void;
};

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      locationServices: true,
      setLocationServices: (locationServices) => set({ locationServices }),
    }),
    { name: 'movesync.settings-store', version: 1, storage: createJSONStorage(() => appStorage) }
  )
);
