import { apiRequest } from "@/lib/api/api-client";
import { paginated, tripSchema, type TripStatus } from "@/lib/transit/transit-schemas";

export type TripFilters = { search: string; status: TripStatus | "all"; from: string; to: string; page: number };

export const tripsService = {
  list: (filters: TripFilters) =>
    apiRequest(paginated(tripSchema), {
      method: "GET",
      url: "/admin/trips",
      params: {
        search: filters.search.trim() || undefined,
        status: filters.status === "all" ? undefined : filters.status,
        from: filters.from || undefined,
        to: filters.to || undefined,
        page: filters.page,
        pageSize: 20,
      },
    }),
  detail: (id: string) => apiRequest(tripSchema, { method: "GET", url: `/admin/trips/${id}` }),
  cancel: (id: string, reason: string) => apiRequest(tripSchema, { method: "POST", url: `/admin/trips/${id}/cancel`, data: { reason } }),
};
