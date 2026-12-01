import { z } from "zod";

import { apiRequest } from "@/lib/api/api-client";
import type { LatLng } from "@/lib/transit/transit-schemas";

import {
  routeDetailSchema,
  routeSummarySchema,
  type RouteFilters,
  type RouteFormValues,
  type RouteStatus,
} from "../schemas/route-schemas";

export const routesService = {
  list: (filters: RouteFilters) =>
    apiRequest(z.array(routeSummarySchema), {
      method: "GET",
      url: "/admin/routes",
      params: {
        search: filters.search.trim() || undefined,
        status: filters.status === "all" ? undefined : filters.status,
        vehicleType: filters.vehicleType === "all" ? undefined : filters.vehicleType,
      },
    }),

  detail: (id: string) => apiRequest(routeDetailSchema, { method: "GET", url: `/admin/routes/${id}` }),

  create: (values: RouteFormValues) =>
    apiRequest(routeDetailSchema, {
      method: "POST",
      url: "/admin/routes",
      data: { ...values, direction: values.direction || undefined },
    }),

  update: (id: string, values: Partial<RouteFormValues> & { status?: RouteStatus }) =>
    apiRequest(routeDetailSchema, { method: "PATCH", url: `/admin/routes/${id}`, data: values }),

  setStops: (id: string, stops: { name: string; lat: number; lng: number }[]) =>
    apiRequest(routeDetailSchema, { method: "PUT", url: `/admin/routes/${id}/stops`, data: { stops } }),

  setPath: (id: string, points: LatLng[]) =>
    apiRequest(routeDetailSchema, { method: "PUT", url: `/admin/routes/${id}/path`, data: { points } }),
};
