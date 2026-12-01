import type { z } from 'zod';

import type { OccupancyStatus, VehicleType } from '@/types/transit';
import type {
  APPLICATION_VEHICLE_TYPES,
  DOCUMENT_TYPES,
  documentFileSchema,
  driverApplicationSchema,
  LICENSE_TYPES,
} from '@/validators/driver-application-schema';

export type DriverApplication = z.infer<typeof driverApplicationSchema>;

export type RegistrationStatus = DriverApplication['status'];

export type DriverCorrection = DriverApplication['corrections'][number];

export type DriverApplicationValues = DriverApplication['values'];

export type DriverDocumentType = (typeof DOCUMENT_TYPES)[number];

export type ApplicationVehicleType = (typeof APPLICATION_VEHICLE_TYPES)[number];

export type LicenseType = (typeof LICENSE_TYPES)[number];

export type DriverDocumentFile = z.infer<typeof documentFileSchema>;

export type DriverDocumentFiles = Partial<Record<DriverDocumentType, DriverDocumentFile>>;

export type DriverVehicle = {
  id: string;
  type: VehicleType;
  /** e.g. "Jeepney • 01A". */
  name: string;
  plateNumber: string;
  model: string;
  capacity: number;
  routeId: string;
  /** e.g. "Opao – Mandaue". */
  assignedRoute: string;
};

export type DriverDocument = {
  id: string;
  title: string;
  hint: string;
  uploaded: boolean;
};

export type TripRecord = {
  id: string;
  /** ISO date, e.g. "2026-11-18". */
  date: string;
  startTime: string;
  durationMin: number;
  route: string;
  finalOccupancyCount: number | null;
  capacity: number;
  finalOccupancy: OccupancyStatus;
};
