import type { StateStorage } from 'zustand/middleware';

// Web uses localStorage: expo-sqlite on web needs WASM + COOP/COEP headers, which isn't
// worth it for small client flags. Guarded for server rendering and blocked storage.
export const appStorage: StateStorage = {
  getItem: (key) => {
    try {
      return globalThis.localStorage?.getItem(key) ?? null;
    } catch {
      return null;
    }
  },
  setItem: (key, value) => {
    try {
      globalThis.localStorage?.setItem(key, value);
    } catch {
      // storage unavailable (private mode, SSR) — keep in-memory state only
    }
  },
  removeItem: (key) => {
    try {
      globalThis.localStorage?.removeItem(key);
    } catch {
      // ignore
    }
  },
};
