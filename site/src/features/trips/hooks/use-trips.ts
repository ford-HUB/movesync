import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { errorMessage } from "@/lib/api/api-error";

import { tripsService, type TripFilters } from "../services/trips-service";

export const tripKeys = {
  all: ["trips"] as const,
  lists: () => [...tripKeys.all, "list"] as const,
  list: (filters: TripFilters) => [...tripKeys.lists(), filters] as const,
  detail: (id: string) => [...tripKeys.all, "detail", id] as const,
};

export const useTrips = (filters: TripFilters) =>
  useQuery({ queryKey: tripKeys.list(filters), queryFn: () => tripsService.list(filters), placeholderData: keepPreviousData });

export const useTripDetail = (id: string) => useQuery({ queryKey: tripKeys.detail(id), queryFn: () => tripsService.detail(id) });

export function useCancelTrip(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (reason: string) => tripsService.cancel(id, reason),
    onSuccess: (trip) => {
      queryClient.setQueryData(tripKeys.detail(id), trip);
      void queryClient.invalidateQueries({ queryKey: tripKeys.lists() });
      void queryClient.invalidateQueries({ queryKey: ["tracking"] });
      toast.success("Trip cancelled");
    },
    onError: (error) => toast.error(errorMessage(error)),
  });
}
