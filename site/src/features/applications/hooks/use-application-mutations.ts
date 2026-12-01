import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { ApiError, errorMessage } from "@/lib/api/api-error";

import type { ApplicationDetail, DocumentDecisionValues } from "../schemas/application-schemas";
import { applicationsService } from "../services/applications-service";
import { documentsService } from "../services/documents-service";
import { verificationService } from "../services/verification-service";
import { applicationKeys } from "./application-keys";

type MutationOptions = { successMessage?: string; refreshLists?: boolean };

function useApplicationMutation<TInput>(
  id: string,
  mutationFn: (input: TInput) => Promise<ApplicationDetail>,
  { successMessage, refreshLists = false }: MutationOptions = {},
) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn,
    onSuccess: (detail) => {
      queryClient.setQueryData(applicationKeys.detail(id), detail);
      void queryClient.invalidateQueries({ queryKey: applicationKeys.history(id) });
      void queryClient.invalidateQueries({ queryKey: applicationKeys.lists() });
      if (refreshLists) void queryClient.invalidateQueries({ queryKey: applicationKeys.stats() });
      if (successMessage) toast.success(successMessage);
    },
    onError: (error) => {
      if (error instanceof ApiError && (error.status === 409 || error.status === 404)) {
        void queryClient.invalidateQueries({ queryKey: applicationKeys.detail(id) });
        void queryClient.invalidateQueries({ queryKey: applicationKeys.history(id) });
      }
      if (!(error instanceof ApiError && error.status === 422)) toast.error(errorMessage(error));
    },
  });
}

export function useVerifyDocument(id: string) {
  return useApplicationMutation(
    id,
    ({ documentId, ...decision }: DocumentDecisionValues & { documentId: string }) =>
      documentsService.updateStatus(id, documentId, decision),
    { successMessage: "Document updated", refreshLists: true },
  );
}

export function useUpdateChecklistItem(id: string) {
  return useApplicationMutation(
    id,
    ({ key, checked }: { key: string; checked: boolean }) => verificationService.setChecklistItem(id, key, checked),
    { refreshLists: true },
  );
}

export function useAddReviewNote(id: string) {
  return useApplicationMutation(id, (body: string) => verificationService.addNote(id, body), {
    successMessage: "Note added",
  });
}

export function useApproveApplication(id: string) {
  return useApplicationMutation(id, (note: string) => applicationsService.approve(id, note), {
    successMessage: "Application approved",
    refreshLists: true,
  });
}

export function useRequestCorrections(id: string) {
  return useApplicationMutation(
    id,
    (items: { targetType: "field" | "document"; target: string; reason: string }[]) =>
      applicationsService.requestCorrections(id, items),
    { successMessage: "Correction request sent to the driver", refreshLists: true },
  );
}

export function useRejectApplication(id: string) {
  return useApplicationMutation(id, (reason: string) => applicationsService.reject(id, reason), {
    successMessage: "Application rejected",
    refreshLists: true,
  });
}
