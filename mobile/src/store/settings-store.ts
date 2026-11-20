import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { appStorage } from '@/lib/storage';

type SettingsState = {
  locationServices: boolean;
  pushNotifications: boolean;
  language: 'English' | 'Cebuano' | 'Filipino';
  setLocationServices: (on: boolean) => void;
  setPushNotifications: (on: boolean) => void;
};

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      locationServices: true,
      pushNotifications: true,
      language: 'English',
      setLocationServices: (locationServices) => set({ locationServices }),
      setPushNotifications: (pushNotifications) => set({ pushNotifications }),
    }),
    { name: 'movesync.settings-store', version: 1, storage: createJSONStorage(() => appStorage) }
  )
);
