import { create } from 'zustand';

import type { DriverDocumentFile, DriverDocumentFiles, DriverDocumentType } from '@/types/driver';

type CommuterDraft = {
  fullName: string;
  username: string;
  email: string;
  phone: string;
  birthDate: string;
  gender: string;
};

export type DriverDraft = {
  fullName: string;
  username: string;
  phone: string;
  email: string;
  birthDate: string;
  address: string;
  licenseNumber: string;
  licenseType: string;
  licenseExpiry: string;
  vehicleType: string;
  plateNumber: string;
  make: string;
  model: string;
  capacity: string;
  experience: string;
  remarks: string;
};

type RegistrationState = {
  commuter: Partial<CommuterDraft>;
  driver: Partial<DriverDraft>;
  driverDocs: DriverDocumentFiles;
  setCommuter: (values: Partial<CommuterDraft>) => void;
  setDriver: (values: Partial<DriverDraft>) => void;
  setDriverDoc: (type: DriverDocumentType, file: DriverDocumentFile | undefined) => void;
  reset: () => void;
};

export const useRegistrationStore = create<RegistrationState>()((set) => ({
  commuter: {},
  driver: {},
  driverDocs: {},
  setCommuter: (values) => set((s) => ({ commuter: { ...s.commuter, ...values } })),
  setDriver: (values) => set((s) => ({ driver: { ...s.driver, ...values } })),
  setDriverDoc: (type, file) => set((s) => ({ driverDocs: { ...s.driverDocs, [type]: file } })),
  reset: () => set({ commuter: {}, driver: {}, driverDocs: {} }),
}));
