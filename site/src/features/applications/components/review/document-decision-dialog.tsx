"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { useForm } from "react-hook-form";

import { fieldAria, FormField } from "@/components/shared/form-field";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";

import { useVerifyDocument } from "../../hooks/use-application-mutations";
import { documentDecisionSchema, type ApplicationDocument, type DocumentDecisionValues } from "../../schemas/application-schemas";

export type DocumentDecisionRequest = { document: ApplicationDocument; status: "invalid" | "correction_required" };

const COPY = {
  invalid: {
    title: "Mark document invalid",
    description: "Use this when the document is fake, unreadable, expired, or doesn't belong to this applicant.",
    action: "Mark invalid",
  },
  correction_required: {
    title: "Request a document correction",
    description: "The driver will be asked to upload a corrected version when you send the correction request.",
    action: "Flag for correction",
  },
} as const;

type Props = { applicationId: string; request: DocumentDecisionRequest | null; onClose: () => void };

export function DocumentDecisionDialog({ applicationId, request, onClose }: Props) {
  return (
    <Dialog open={request !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-lg">
        {request ? <DecisionForm key={`${request.document.id}-${request.status}`} applicationId={applicationId} request={request} onClose={onClose} /> : null}
      </DialogContent>
    </Dialog>
  );
}

function DecisionForm({ applicationId, request, onClose }: { applicationId: string; request: DocumentDecisionRequest; onClose: () => void }) {
  const mutation = useVerifyDocument(applicationId);
  const copy = COPY[request.status];
  const form = useForm<DocumentDecisionValues>({
    resolver: zodResolver(documentDecisionSchema),
    defaultValues: { status: request.status, reason: "" },
  });
  const reasonError = form.formState.errors.reason?.message;

  const submit = form.handleSubmit((values) =>
    mutation.mutate({ ...values, documentId: request.document.id }, { onSuccess: onClose }),
  );

  return (
    <form onSubmit={submit} noValidate className="grid gap-4">
      <DialogHeader>
        <DialogTitle>{copy.title}</DialogTitle>
        <DialogDescription>
          <span className="font-semibold text-foreground">{request.document.label}.</span> {copy.description}
        </DialogDescription>
      </DialogHeader>
      <FormField id="document-reason" label="Reason" error={reasonError} hint="The driver and other reviewers will see this reason.">
        <Textarea
          {...fieldAria("document-reason", reasonError)}
          rows={4}
          autoFocus
          placeholder="e.g. The plate number on the OR/CR doesn't match the declared plate."
          {...form.register("reason")}
        />
      </FormField>
      <DialogFooter>
        <Button type="button" variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" variant={request.status === "invalid" ? "destructive-solid" : "default"} disabled={mutation.isPending}>
          {mutation.isPending ? <Loader2 className="animate-spin" aria-hidden /> : null}
          {copy.action}
        </Button>
      </DialogFooter>
    </form>
  );
}
