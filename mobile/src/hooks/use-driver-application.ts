import { useAuth } from '@clerk/expo';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { IN_REVIEW_STATUSES, LICENSE_TYPE_BY_LABEL, VEHICLE_TYPE_BY_LABEL } from '@/constants/driver-application';
import { useAccountSignUp } from '@/hooks/use-account-sign-up';
import { toIsoDate, toPhE164 } from '@/lib/registration-format';
import { authService } from '@/services/auth-service';
import {
  buildApplicationFormData,
  driverApplicationService,
  type ApplicationFields,
} from '@/services/driver-application-service';
import type { DriverDraft } from '@/store/registration-store';
import type { DriverApplication, DriverDocumentFiles } from '@/types/driver';
import type { RegisterDriverInput } from '@/types/user';

const STATUS_POLL_MS = 15_000;

export const driverApplicationKeys = {
  all: ['driver-application'] as const,
  mine: () => [...driverApplicationKeys.all, 'mine'] as const,
  account: () => [...driverApplicationKeys.all, 'account'] as const,
};

export function useApiToken() {
  const { getToken } = useAuth();
  return async () => {
    const token = await getToken();
    if (!token) throw new Error('Your session has ended. Please sign in again.');
    return token;
  };
}

const isInReview = (application: DriverApplication | null | undefined) =>
  !!application && (IN_REVIEW_STATUSES as readonly string[]).includes(application.status);

export function useMyDriverApplication() {
  const { isLoaded, isSignedIn } = useAuth();
  const token = useApiToken();
  return useQuery({
    queryKey: driverApplicationKeys.mine(),
    queryFn: async () => driverApplicationService.getMine(await token()),
    enabled: isLoaded && !!isSignedIn,
    refetchInterval: (query) => (isInReview(query.state.data) ? STATUS_POLL_MS : false),
  });
}

export function useDriverAccount(enabled: boolean) {
  const token = useApiToken();
  return useQuery({
    queryKey: driverApplicationKeys.account(),
    queryFn: async () => authService.getMe(await token()),
    enabled,
    retry: false,
  });
}

function toDriverInput(draft: Partial<DriverDraft>): RegisterDriverInput {
  return {
    fullName: draft.fullName ?? '',
    birthDate: toIsoDate(draft.birthDate ?? ''),
    phone: toPhE164(draft.phone ?? ''),
  };
}

function toApplicationFields(draft: Partial<DriverDraft>): ApplicationFields {
  return {
    address: draft.address,
    licenseNumber: draft.licenseNumber,
    licenseType: LICENSE_TYPE_BY_LABEL[draft.licenseType ?? ''],
    licenseExpiry: draft.licenseExpiry ? toIsoDate(draft.licenseExpiry) : undefined,
    vehicleType: VEHICLE_TYPE_BY_LABEL[draft.vehicleType ?? ''],
    plateNumber: draft.plateNumber,
    vehicleMake: draft.make,
    vehicleModel: draft.model,
    passengerCapacity: draft.capacity,
    experienceYears: draft.experience || undefined,
    remarks: draft.remarks?.trim() || undefined,
  };
}

export function useDriverSignUp() {
  const account = useAccountSignUp();
  const queryClient = useQueryClient();

  const verify = useMutation({
    mutationFn: async ({ code, draft }: { code: string; draft: Partial<DriverDraft> }) =>
      authService.registerDriver(toDriverInput(draft), await account.verifyEmail(code)),
    onSuccess: (user) => queryClient.setQueryData(driverApplicationKeys.account(), user),
  });

  return { start: account.start, resendCode: account.resendCode, verify };
}

export function useSaveDriverProfile() {
  const token = useApiToken();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (draft: Partial<DriverDraft>) => authService.registerDriver(toDriverInput(draft), await token()),
    onSuccess: (user) => queryClient.setQueryData(driverApplicationKeys.account(), user),
  });
}

function useApplicationMutation<TInput>(send: (input: TInput, token: string) => Promise<DriverApplication | null>) {
  const token = useApiToken();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: TInput) => send(input, await token()),
    onSuccess: (application) => queryClient.setQueryData(driverApplicationKeys.mine(), application),
  });
}

export const useSubmitDriverApplication = () =>
  useApplicationMutation(
    ({ draft, documents }: { draft: Partial<DriverDraft>; documents: DriverDocumentFiles }, token) =>
      driverApplicationService.submit(buildApplicationFormData(toApplicationFields(draft), documents), token)
  );

export const useResubmitDriverApplication = () =>
  useApplicationMutation(
    ({ fields, documents }: { fields: ApplicationFields; documents: DriverDocumentFiles }, token) =>
      driverApplicationService.resubmit(buildApplicationFormData(fields, documents), token)
  );
