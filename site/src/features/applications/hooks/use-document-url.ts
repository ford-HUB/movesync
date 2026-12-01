import { useQuery } from "@tanstack/react-query";

import { documentsService } from "../services/documents-service";
import { applicationKeys } from "./application-keys";

const URL_REFRESH_MS = 4 * 60_000;

export function useDocumentUrl(applicationId: string, documentId: string | null) {
  return useQuery({
    queryKey: applicationKeys.documentUrl(applicationId, documentId ?? ""),
    queryFn: () => documentsService.getViewUrl(applicationId, documentId!),
    enabled: Boolean(documentId),
    staleTime: URL_REFRESH_MS,
    gcTime: URL_REFRESH_MS,
    refetchInterval: URL_REFRESH_MS,
    refetchOnWindowFocus: false,
  });
}
