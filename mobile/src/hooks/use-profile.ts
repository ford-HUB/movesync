import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { userService } from '@/services/user-service';
import { useAuthStore } from '@/store/auth-store';
import type { ProfileUpdate } from '@/types/user';

export const userKeys = {
  all: ['user'] as const,
  profile: (role: string, method: string) => [...userKeys.all, 'profile', role, method] as const,
};

export function useProfile() {
  const role = useAuthStore((s) => s.session?.role ?? 'commuter');
  const method = useAuthStore((s) => s.session?.method ?? 'email');
  return useQuery({
    queryKey: userKeys.profile(role, method),
    queryFn: () => userService.getProfile(role, method),
  });
}

export function useUpdateProfile() {
  const role = useAuthStore((s) => s.session?.role ?? 'commuter');
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (update: ProfileUpdate) => userService.updateProfile(role, update),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: userKeys.all }),
  });
}
