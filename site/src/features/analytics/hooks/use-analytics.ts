import { keepPreviousData, useQuery } from "@tanstack/react-query";

import { analyticsService } from "../services/analytics-service";

export const analyticsKeys = {
  all: ["analytics"] as const,
  overview: () => [...analyticsKeys.all, "overview"] as const,
  trips: (range: { from: string; to: string }) => [...analyticsKeys.all, "trips", range] as const,
};

export const useOverview = () =>
  useQuery({ queryKey: analyticsKeys.overview(), queryFn: analyticsService.overview, refetchInterval: 30_000 });

export const useTripAnalytics = (range: { from: string; to: string }) =>
  useQuery({ queryKey: analyticsKeys.trips(range), queryFn: () => analyticsService.trips(range), placeholderData: keepPreviousData });
