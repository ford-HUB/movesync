import { keepPreviousData, useQuery } from "@tanstack/react-query";

import type { ApplicationFilters } from "../schemas/application-schemas";
import { applicationsService } from "../services/applications-service";
import { applicationKeys } from "./application-keys";

export function useApplications(filters: ApplicationFilters) {
  return useQuery({
    queryKey: applicationKeys.list(filters),
    queryFn: () => applicationsService.list(filters),
    placeholderData: keepPreviousData,
  });
}

export function useApplicationStats() {
  return useQuery({ queryKey: applicationKeys.stats(), queryFn: applicationsService.stats });
}

export function useApplicationDetails(id: string) {
  return useQuery({ queryKey: applicationKeys.detail(id), queryFn: () => applicationsService.detail(id) });
}

export function useApplicationHistory(id: string) {
  return useQuery({ queryKey: applicationKeys.history(id), queryFn: () => applicationsService.history(id) });
}
