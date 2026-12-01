import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { errorMessage } from "@/lib/api/api-error";

import type { AccountStatus, DriverFilters } from "../schemas/driver-schemas";
import { driversService } from "../services/drivers-service";

export const driverKeys = {
  all: ["drivers"] as const,
  lists: () => [...driverKeys.all, "list"] as const,
  list: (filters: DriverFilters) => [...driverKeys.lists(), filters] as const,
  detail: (id: string) => [...driverKeys.all, "detail", id] as const,
};

export const useDrivers = (filters: DriverFilters) =>
  useQuery({ queryKey: driverKeys.list(filters), queryFn: () => driversService.list(filters), placeholderData: keepPreviousData });

export const useDriverDetail = (id: string) => useQuery({ queryKey: driverKeys.detail(id), queryFn: () => driversService.detail(id) });

export function useSetDriverStatus(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ status, reason }: { status: AccountStatus; reason?: string }) => driversService.setStatus(id, status, reason),
    onSuccess: (driver) => {
      queryClient.setQueryData(driverKeys.detail(id), driver);
      void queryClient.invalidateQueries({ queryKey: driverKeys.lists() });
      toast.success(driver.status === "suspended" ? "Driver suspended" : "Driver reactivated");
    },
    onError: (error) => toast.error(errorMessage(error)),
  });
}
