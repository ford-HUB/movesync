import { useSyncExternalStore } from 'react';

import { useAuthStore } from '@/store/auth-store';

/** True once the persisted auth store has been read from device storage. */
export function useAuthStoreHydrated() {
  return useSyncExternalStore(
    (onChange) => useAuthStore.persist.onFinishHydration(onChange),
    () => useAuthStore.persist.hasHydrated(),
    () => false
  );
}
