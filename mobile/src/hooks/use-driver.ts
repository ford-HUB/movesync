import { useQuery } from '@tanstack/react-query';

import { driverService } from '@/services/driver-service';
import { useAuthStore } from '@/store/auth-store';

export const driverKeys = {
  all: ['driver'] as const,
  vehicle: () => [...driverKeys.all, 'vehicle'] as const,
  documents: () => [...driverKeys.all, 'documents'] as const,
  trips: () => [...driverKeys.all, 'trips'] as const,
  registration: (submittedAt: number | null) =>
    [...driverKeys.all, 'registration', submittedAt] as const,
};

export const useDriverVehicle = () =>
  useQuery({ queryKey: driverKeys.vehicle(), queryFn: driverService.getVehicle });

export const useDriverDocuments = () =>
  useQuery({ queryKey: driverKeys.documents(), queryFn: driverService.getDocuments });

export const useTripHistory = () =>
  useQuery({ queryKey: driverKeys.trips(), queryFn: driverService.getTripHistory });

/** Registration review status; polls while it's still under review. */
export function useRegistrationStatus() {
  const submittedAt = useAuthStore((s) => s.driverRegistrationSubmittedAt);
  return useQuery({
    queryKey: driverKeys.registration(submittedAt),
    queryFn: () => driverService.getRegistrationStatus(submittedAt),
    refetchInterval: (query) => (query.state.data === 'approved' ? false : 5000),
  });
}
