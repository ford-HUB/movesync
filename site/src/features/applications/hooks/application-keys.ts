import type { ApplicationFilters } from "../schemas/application-schemas";

export const applicationKeys = {
  all: ["driver-applications"] as const,
  lists: () => [...applicationKeys.all, "list"] as const,
  list: (filters: ApplicationFilters) => [...applicationKeys.lists(), filters] as const,
  stats: () => [...applicationKeys.all, "stats"] as const,
  detail: (id: string) => [...applicationKeys.all, "detail", id] as const,
  history: (id: string) => [...applicationKeys.all, "history", id] as const,
  documentUrl: (id: string, documentId: string) => [...applicationKeys.all, "document-url", id, documentId] as const,
};
