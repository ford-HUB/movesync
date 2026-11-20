import { MOCK_DRIVER_DOCUMENTS, MOCK_DRIVER_VEHICLE, MOCK_TRIP_HISTORY } from '@/mocks/driver';
import { mockResponse } from '@/services/mock-latency';
import type { RegistrationStatus } from '@/types/driver';

/** Mock review time: a freshly submitted registration is "approved by the admin" after this. */
const MOCK_REVIEW_MS = 20_000;

export const driverService = {
  getVehicle: () => mockResponse(MOCK_DRIVER_VEHICLE),
  getDocuments: () => mockResponse(MOCK_DRIVER_DOCUMENTS),
  getTripHistory: () => mockResponse(MOCK_TRIP_HISTORY),

  /** `submittedAt` = when this device submitted a registration (null = existing account). */
  getRegistrationStatus: (submittedAt: number | null) => {
    const status: RegistrationStatus =
      submittedAt && Date.now() - submittedAt < MOCK_REVIEW_MS ? 'under_review' : 'approved';
    return mockResponse(status);
  },
};
