import { apiRequest } from "@/lib/api/api-client";

import { overviewSchema, tripAnalyticsSchema } from "../schemas/analytics-schemas";

export const analyticsService = {
  overview: () => apiRequest(overviewSchema, { method: "GET", url: "/analytics/overview" }),
  trips: (range: { from: string; to: string }) =>
    apiRequest(tripAnalyticsSchema, { method: "GET", url: "/analytics/trips", params: { from: range.from || undefined, to: range.to || undefined } }),
};
