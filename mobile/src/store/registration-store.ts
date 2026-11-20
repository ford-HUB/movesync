import { create } from 'zustand';

/** In-progress sign-up drafts shared across the multi-step registration screens. */
type CommuterDraft = {
  fullName: string;
  email: string;
  phone: string;
  birthDate: string;
  gender: string;
};

type DriverDraft = {
  fullName: string;
  phone: string;
  email: string;
  birthDate: string;
  licenseNumber: string;
  licenseType: string;
  vehicleType: string;
  plateNumber: string;
  model: string;
  capacity: string;
};

export type DriverDocKey = 'license' | 'other' | 'vehicle';

type RegistrationState = {
  commuter: Partial<CommuterDraft>;
  driver: Partial<DriverDraft>;
  /** Mock uploads: doc key → file name. */
  driverDocs: Partial<Record<DriverDocKey, string>>;
  setCommuter: (values: Partial<CommuterDraft>) => void;
  setDriver: (values: Partial<DriverDraft>) => void;
  setDriverDoc: (key: DriverDocKey, fileName: string | undefined) => void;
  reset: () => void;
};

export const useRegistrationStore = create<RegistrationState>()((set) => ({
  commuter: {},
  driver: {},
  driverDocs: {},
  setCommuter: (values) => set((s) => ({ commuter: { ...s.commuter, ...values } })),
  setDriver: (values) => set((s) => ({ driver: { ...s.driver, ...values } })),
  setDriverDoc: (key, fileName) => set((s) => ({ driverDocs: { ...s.driverDocs, [key]: fileName } })),
  reset: () => set({ commuter: {}, driver: {}, driverDocs: {} }),
}));
