import { z } from "zod";

import { apiRequest } from "@/lib/api/api-client";

import {
  applicationDetailSchema,
  applicationEventSchema,
  applicationStatsSchema,
  paginatedApplicationsSchema,
  type ApplicationFilters,
} from "../schemas/application-schemas";

function toQuery(filters: ApplicationFilters) {
  return {
    search: filters.search.trim() || undefined,
    status: filters.status === "all" ? undefined : filters.status,
    vehicleType: filters.vehicleType === "all" ? undefined : filters.vehicleType,
    submittedFrom: filters.submittedFrom || undefined,
    submittedTo: filters.submittedTo || undefined,
    sort: filters.sort,
    order: filters.order,
    page: filters.page,
    pageSize: filters.pageSize,
  };
}

export const applicationsService = {
  list: (filters: ApplicationFilters) =>
    apiRequest(paginatedApplicationsSchema, { method: "GET", url: "/driver-applications", params: toQuery(filters) }),

  stats: () => apiRequest(applicationStatsSchema, { method: "GET", url: "/driver-applications/stats" }),

  detail: (id: string) => apiRequest(applicationDetailSchema, { method: "GET", url: `/driver-applications/${id}` }),

  history: (id: string) =>
    apiRequest(z.array(applicationEventSchema), { method: "GET", url: `/driver-applications/${id}/history` }),

  approve: (id: string, note: string) =>
    apiRequest(applicationDetailSchema, {
      method: "POST",
      url: `/driver-applications/${id}/approve`,
      data: note ? { note } : {},
    }),

  requestCorrections: (
    id: string,
    items: { targetType: "field" | "document"; target: string; reason: string }[],
  ) =>
    apiRequest(applicationDetailSchema, {
      method: "POST",
      url: `/driver-applications/${id}/corrections`,
      data: { items },
    }),

  reject: (id: string, reason: string) =>
    apiRequest(applicationDetailSchema, {
      method: "POST",
      url: `/driver-applications/${id}/reject`,
      data: { reason },
    }),
};
