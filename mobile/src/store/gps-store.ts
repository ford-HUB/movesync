import { create } from 'zustand';

export type GpsPermission = 'unknown' | 'foreground' | 'background' | 'denied';

type GpsState = {
  permission: GpsPermission;
  servicesEnabled: boolean;
  lastFixAt: number | null;
  lastFix: { lat: number; lng: number; heading: number | null } | null;
  lastAccuracy: number | null;
  lastSentAt: number | null;
  lastError: string | null;
  queued: number;
  socketConnected: boolean;
  patch: (next: Partial<Omit<GpsState, 'patch'>>) => void;
};

export const useGpsStore = create<GpsState>()((set) => ({
  permission: 'unknown',
  servicesEnabled: true,
  lastFixAt: null,
  lastFix: null,
  lastAccuracy: null,
  lastSentAt: null,
  lastError: null,
  queued: 0,
  socketConnected: false,
  patch: (next) => set(next),
}));
