import type { OccupancyStatus, VehicleType } from '@/types/transit';

export type RegistrationStatus = 'pending_review' | 'under_review' | 'approved' | 'rejected';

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
  finalOccupancyCount: number;
  capacity: number;
  finalOccupancy: OccupancyStatus;
};
