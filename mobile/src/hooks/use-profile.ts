import { useAuth } from '@clerk/expo';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { useApiToken } from '@/hooks/use-driver-application';
import { userService } from '@/services/user-service';
import { useAuthStore } from '@/store/auth-store';
import type { ProfileUpdate } from '@/types/user';

export const userKeys = {
  all: ['user'] as const,
  profile: (method: string) => [...userKeys.all, 'profile', method] as const,
};

export function useProfile() {
  const token = useApiToken();
  const method = useAuthStore((s) => s.session?.method ?? 'email');
  const { isLoaded, isSignedIn } = useAuth();
  return useQuery({
    queryKey: userKeys.profile(method),
    queryFn: async () => userService.getProfile(await token(), method),
    enabled: isLoaded && !!isSignedIn,
    staleTime: 30 * 60_000,
  });
}

export function useSetRideAlerts() {
  const token = useApiToken();
  const method = useAuthStore((s) => s.session?.method ?? 'email');
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (on: boolean) => userService.setRideAlerts(await token(), method, on),
    onSuccess: (profile) => queryClient.setQueryData(userKeys.profile(method), profile),
  });
}

export function useUpdateProfile() {
  const token = useApiToken();
  const method = useAuthStore((s) => s.session?.method ?? 'email');
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (update: ProfileUpdate) => userService.updateProfile(await token(), method, update),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: userKeys.all }),
  });
}
