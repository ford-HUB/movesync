import { useQuery } from "@tanstack/react-query";

import { authService } from "../services/auth-service";

export const adminSessionKey = ["admin-session"] as const;

export function useAdminSession(enabled: boolean) {
  return useQuery({
    queryKey: adminSessionKey,
    queryFn: authService.getAdminProfile,
    enabled,
    staleTime: 5 * 60_000,
  });
}
