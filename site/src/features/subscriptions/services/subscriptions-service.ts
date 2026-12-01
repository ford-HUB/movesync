import { z } from "zod";

import { apiRequest } from "@/lib/api/api-client";

import {
  driverSubscriptionSchema,
  paginatedSubscriptionsSchema,
  planSchema,
  subscriptionDriverSchema,
  type SubscriptionFilters,
} from "../schemas/subscription-schemas";

export type PlanInput = {
  name: string;
  priceCentavos: number;
  periodMonths: number;
  vehicleLimit: number;
  features: string[];
  highlighted: boolean;
  status?: "active" | "archived";
};

export const subscriptionsService = {
  plans: (includeArchived = false) =>
    apiRequest(z.array(planSchema), { method: "GET", url: "/subscription-plans", params: { includeArchived } }),
  createPlan: (input: PlanInput) => apiRequest(planSchema, { method: "POST", url: "/subscription-plans", data: input }),
  updatePlan: (id: string, input: Partial<PlanInput>) =>
    apiRequest(planSchema, { method: "PATCH", url: `/subscription-plans/${id}`, data: input }),
  list: (filters: SubscriptionFilters) =>
    apiRequest(paginatedSubscriptionsSchema, {
      method: "GET",
      url: "/driver-subscriptions",
      params: {
        search: filters.search.trim() || undefined,
        state: filters.state === "all" ? undefined : filters.state,
        page: filters.page,
        pageSize: 10,
      },
    }),
  unassignedDrivers: () =>
    apiRequest(z.array(subscriptionDriverSchema), { method: "GET", url: "/driver-subscriptions/unassigned-drivers" }),
  assign: (input: { driverId: string; planId: string; startsOn?: string }) =>
    apiRequest(driverSubscriptionSchema, { method: "POST", url: "/driver-subscriptions", data: input }),
  renew: (id: string) => apiRequest(driverSubscriptionSchema, { method: "POST", url: `/driver-subscriptions/${id}/renew` }),
  changePlan: (id: string, planId: string) =>
    apiRequest(driverSubscriptionSchema, { method: "PATCH", url: `/driver-subscriptions/${id}/plan`, data: { planId } }),
  cancel: (id: string) => apiRequest(driverSubscriptionSchema, { method: "POST", url: `/driver-subscriptions/${id}/cancel` }),
};
