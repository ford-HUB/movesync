import { useAuth } from '@clerk/expo';
import { useQuery } from '@tanstack/react-query';

import { useApiToken } from '@/hooks/use-driver-application';
import { notificationService } from '@/services/notification-service';

export const notificationKeys = { all: ['notifications'] as const };

export function useNotifications() {
  const token = useApiToken();
  const { isLoaded, isSignedIn } = useAuth();
  return useQuery({
    queryKey: notificationKeys.all,
    queryFn: async () => notificationService.getNotifications(await token()),
    enabled: isLoaded && !!isSignedIn,
    refetchInterval: 60_000,
  });
}
