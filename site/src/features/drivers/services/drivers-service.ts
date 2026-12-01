import { apiRequest } from "@/lib/api/api-client";

import { driverDetailSchema, paginatedDriversSchema, type AccountStatus, type DriverFilters } from "../schemas/driver-schemas";

export const driversService = {
  list: (filters: DriverFilters) =>
    apiRequest(paginatedDriversSchema, {
      method: "GET",
      url: "/drivers",
      params: {
        search: filters.search.trim() || undefined,
        status: filters.status === "all" ? undefined : filters.status,
        page: filters.page,
        pageSize: 10,
      },
    }),
  detail: (id: string) => apiRequest(driverDetailSchema, { method: "GET", url: `/drivers/${id}` }),
  setStatus: (id: string, status: AccountStatus, reason?: string) =>
    apiRequest(driverDetailSchema, { method: "PATCH", url: `/drivers/${id}/status`, data: { status, reason } }),
};
