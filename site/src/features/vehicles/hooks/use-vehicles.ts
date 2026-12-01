import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { ApiError, errorMessage } from "@/lib/api/api-error";
import type { VehicleType } from "@/lib/transit/transit-schemas";

import type { ModelDecisionValues, VehicleDetail, VehicleFilters } from "../schemas/vehicle-schemas";
import { vehiclesService } from "../services/vehicles-service";

export const vehicleKeys = {
  all: ["vehicles"] as const,
  lists: () => [...vehicleKeys.all, "list"] as const,
  list: (filters: VehicleFilters) => [...vehicleKeys.lists(), filters] as const,
  detail: (id: string) => [...vehicleKeys.all, "detail", id] as const,
  typeSettings: () => [...vehicleKeys.all, "type-settings"] as const,
  model: (id: string) => [...vehicleKeys.all, "model", id] as const,
};

export const useVehicleModel = (id: string) =>
  useQuery({ queryKey: vehicleKeys.model(id), queryFn: () => vehiclesService.modelState(id) });

export function useReviewVehicleModel(id: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ modelId, ...values }: ModelDecisionValues & { modelId: string }) => vehiclesService.reviewModel(id, modelId, values),
    onSuccess: (state, values) => {
      queryClient.setQueryData(vehicleKeys.model(id), state);
      void queryClient.invalidateQueries({ queryKey: vehicleKeys.lists() });
      void queryClient.invalidateQueries({ queryKey: vehicleKeys.detail(id) });
      toast.success(values.status === "verified" ? "3D model approved. Commuters now see it on the map." : "Decision sent to the driver");
    },
    onError: (error) => {
      if (!(error instanceof ApiError && error.errors.length > 0)) toast.error(errorMessage(error));
    },
  });
}

export const useVehicles = (filters: VehicleFilters) =>
  useQuery({ queryKey: vehicleKeys.list(filters), queryFn: () => vehiclesService.list(filters), placeholderData: keepPreviousData });

export const useVehicleDetail = (id: string) =>
  useQuery({ queryKey: vehicleKeys.detail(id), queryFn: () => vehiclesService.detail(id) });

export const useVehicleTypeSettings = () =>
  useQuery({ queryKey: vehicleKeys.typeSettings(), queryFn: vehiclesService.typeSettings });

export function useVehicleMutation<TInput>(
  id: string,
  mutationFn: (input: TInput) => Promise<VehicleDetail>,
  successMessage: string,
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: (vehicle) => {
      queryClient.setQueryData(vehicleKeys.detail(id), vehicle);
      void queryClient.invalidateQueries({ queryKey: vehicleKeys.lists() });
      void queryClient.invalidateQueries({ queryKey: ["routes"] });
      toast.success(successMessage);
    },
    onError: (error) => {
      if (!(error instanceof ApiError && error.errors.length > 0)) toast.error(errorMessage(error));
    },
  });
}

export function useUpdateTypeSetting() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ type, ...changes }: { type: VehicleType; maxCapacity: number; baseFareCentavos: number; baseKm: number; perKmCentavos: number }) =>
      vehiclesService.updateTypeSetting(type, changes),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: vehicleKeys.typeSettings() });
      toast.success("Vehicle type saved");
    },
    onError: (error) => toast.error(errorMessage(error)),
  });
}
