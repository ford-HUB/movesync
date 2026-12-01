import { useMutation, useQueries, useQuery, useQueryClient } from '@tanstack/react-query';

import { useApiToken } from '@/hooks/use-driver-application';
import { toVehicleGeometry, type VehicleModelGeometry } from '@/lib/ply-geometry';
import { vehicleModelService, type ModelUploadFile } from '@/services/vehicle-model-service';
import type { VehicleType } from '@/types/transit';

const modelKeys = {
  geometry: (modelId: string, type: VehicleType) => ['vehicle-model', 'geometry', modelId, type] as const,
  mine: () => ['vehicle-model', 'mine'] as const,
};

const forever = { staleTime: Infinity, gcTime: Infinity, retry: 1 } as const;

export function useVehicleModelGeometry(modelId: string | null | undefined, type: VehicleType) {
  const token = useApiToken();
  return useQuery({
    queryKey: modelKeys.geometry(modelId ?? '', type),
    queryFn: async (): Promise<VehicleModelGeometry> =>
      toVehicleGeometry(await vehicleModelService.download(await token(), modelId!), type),
    enabled: Boolean(modelId),
    ...forever,
  });
}

export function useVehicleModelGeometries(vehicles: { modelId: string | null; type: VehicleType }[]) {
  const token = useApiToken();
  const wanted = vehicles.filter((v): v is { modelId: string; type: VehicleType } => Boolean(v.modelId));
  const results = useQueries({
    queries: wanted.map((v) => ({
      queryKey: modelKeys.geometry(v.modelId, v.type),
      queryFn: async (): Promise<VehicleModelGeometry> =>
        toVehicleGeometry(await vehicleModelService.download(await token(), v.modelId), v.type),
      ...forever,
    })),
  });
  const byId = new Map<string, VehicleModelGeometry>();
  results.forEach((result, index) => {
    if (result.data) byId.set(wanted[index]!.modelId, result.data);
  });
  return byId;
}

export function useMyVehicleModel() {
  const token = useApiToken();
  return useQuery({ queryKey: modelKeys.mine(), queryFn: async () => vehicleModelService.mine(await token()) });
}

export function useUploadVehicleModel() {
  const token = useApiToken();
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (file: ModelUploadFile) => vehicleModelService.upload(await token(), file),
    onSuccess: (state) => queryClient.setQueryData(modelKeys.mine(), state),
  });
}
