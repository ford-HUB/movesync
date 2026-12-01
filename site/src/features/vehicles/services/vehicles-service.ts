import { z } from "zod";

import { apiBinary, apiRequest } from "@/lib/api/api-client";
import type { VehicleType } from "@/lib/transit/transit-schemas";

import {
  paginatedVehiclesSchema,
  vehicleDetailSchema,
  vehicleModelStateSchema,
  type ModelDecisionValues,
  vehicleTypeSettingSchema,
  type VehicleFilters,
  type VehicleStatus,
} from "../schemas/vehicle-schemas";

export const vehiclesService = {
  list: (filters: VehicleFilters) =>
    apiRequest(paginatedVehiclesSchema, {
      method: "GET",
      url: "/vehicles",
      params: {
        search: filters.search.trim() || undefined,
        type: filters.type === "all" ? undefined : filters.type,
        status: filters.status === "all" ? undefined : filters.status,
        page: filters.page,
        pageSize: 10,
      },
    }),
  detail: (id: string) => apiRequest(vehicleDetailSchema, { method: "GET", url: `/vehicles/${id}` }),
  update: (id: string, values: { color?: string; status?: VehicleStatus }) =>
    apiRequest(vehicleDetailSchema, { method: "PATCH", url: `/vehicles/${id}`, data: values }),
  verifyCapacity: (id: string, capacity: number) =>
    apiRequest(vehicleDetailSchema, { method: "PUT", url: `/vehicles/${id}/capacity`, data: { capacity } }),
  assignRoute: (id: string, routeId: string | null) =>
    apiRequest(vehicleDetailSchema, { method: "PUT", url: `/vehicles/${id}/route`, data: { routeId } }),
  modelState: (id: string) => apiRequest(vehicleModelStateSchema, { method: "GET", url: `/vehicles/${id}/model` }),
  modelFile: (modelId: string) => apiBinary({ method: "GET", url: `/vehicle-models/${modelId}/file` }),
  reviewModel: (id: string, modelId: string, { status, reason }: ModelDecisionValues) =>
    apiRequest(vehicleModelStateSchema, {
      method: "PATCH",
      url: `/vehicles/${id}/model/${modelId}`,
      data: status === "verified" ? { status } : { status, reason },
    }),
  modelsAwaitingReview: () =>
    apiRequest(z.object({ count: z.number().int().nonnegative() }), { method: "GET", url: "/vehicle-models/awaiting-review" }),
  typeSettings: () => apiRequest(z.array(vehicleTypeSettingSchema), { method: "GET", url: "/vehicle-types" }),
  updateTypeSetting: (
    type: VehicleType,
    changes: { maxCapacity: number; baseFareCentavos: number; baseKm: number; perKmCentavos: number },
  ) => apiRequest(vehicleTypeSettingSchema, { method: "PUT", url: `/vehicle-types/${type}`, data: changes }),
};
