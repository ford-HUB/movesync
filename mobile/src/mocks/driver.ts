import type { DriverDocument, DriverVehicle, TripRecord } from '@/types/driver';

export const MOCK_DRIVER_VEHICLE: DriverVehicle = {
  id: 'dv-01a',
  type: 'jeepney',
  name: 'Jeepney • 01A',
  plateNumber: 'GAB 1234',
  model: 'Sarao Traditional',
  capacity: 24,
  routeId: 'r-opao-mandaue',
  assignedRoute: 'Opao – Mandaue',
};

export const MOCK_DRIVER_DOCUMENTS: DriverDocument[] = [
  {
    id: 'doc-license',
    title: "Driver's License",
    hint: "Upload a clear photo of your valid driver's license.",
    uploaded: true,
  },
  {
    id: 'doc-other',
    title: 'Other Requirement',
    hint: '(e.g., OR/CR, NBI, etc.) Upload additional required document.',
    uploaded: true,
  },
  {
    id: 'doc-vehicle',
    title: 'Vehicle Documents',
    hint: 'OR/CR, LTFRB franchise, insurance.',
    uploaded: true,
  },
];

export const MOCK_TRIP_HISTORY: TripRecord[] = [
  {
    id: 't-1018',
    date: '2026-11-18',
    startTime: '7:10 AM',
    durationMin: 84,
    route: 'Opao – Mandaue',
    finalOccupancyCount: 22,
    capacity: 24,
    finalOccupancy: 'nearly_full',
  },
  {
    id: 't-1017',
    date: '2026-11-17',
    startTime: '4:35 PM',
    durationMin: 76,
    route: 'Opao – Mandaue',
    finalOccupancyCount: 24,
    capacity: 24,
    finalOccupancy: 'full',
  },
  {
    id: 't-1016',
    date: '2026-11-17',
    startTime: '6:50 AM',
    durationMin: 91,
    route: 'Opao – Mandaue',
    finalOccupancyCount: 15,
    capacity: 24,
    finalOccupancy: 'available',
  },
  {
    id: 't-1015',
    date: '2026-11-16',
    startTime: '5:15 PM',
    durationMin: 80,
    route: 'Opao – Mandaue',
    finalOccupancyCount: 20,
    capacity: 24,
    finalOccupancy: 'nearly_full',
  },
];
