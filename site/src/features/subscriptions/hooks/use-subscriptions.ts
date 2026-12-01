import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { ApiError, errorMessage } from "@/lib/api/api-error";

import type { SubscriptionFilters } from "../schemas/subscription-schemas";
import { subscriptionsService } from "../services/subscriptions-service";

export const subscriptionKeys = {
  all: ["subscriptions"] as const,
  plans: () => [...subscriptionKeys.all, "plans"] as const,
  lists: () => [...subscriptionKeys.all, "list"] as const,
  list: (filters: SubscriptionFilters) => [...subscriptionKeys.lists(), filters] as const,
  unassigned: () => [...subscriptionKeys.all, "unassigned"] as const,
};

export const usePlans = () => useQuery({ queryKey: subscriptionKeys.plans(), queryFn: () => subscriptionsService.plans(true) });

export const useDriverSubscriptions = (filters: SubscriptionFilters) =>
  useQuery({
    queryKey: subscriptionKeys.list(filters),
    queryFn: () => subscriptionsService.list(filters),
    placeholderData: keepPreviousData,
  });

export const useUnassignedDrivers = () =>
  useQuery({ queryKey: subscriptionKeys.unassigned(), queryFn: subscriptionsService.unassignedDrivers });

export function useSubscriptionMutation<TInput, TResult>(
  mutationFn: (input: TInput) => Promise<TResult>,
  successMessage: string,
  options: { silentFieldErrors?: boolean } = {},
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: subscriptionKeys.all });
      void queryClient.invalidateQueries({ queryKey: ["drivers"] });
      void queryClient.invalidateQueries({ queryKey: ["analytics"] });
      toast.success(successMessage);
    },
    onError: (error) => {
      if (options.silentFieldErrors && error instanceof ApiError && error.errors.length > 0) return;
      toast.error(errorMessage(error));
    },
  });
}
