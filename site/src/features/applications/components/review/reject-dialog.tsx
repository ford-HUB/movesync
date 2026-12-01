"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, X } from "lucide-react";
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

import { useRejectApplication } from "../../hooks/use-application-mutations";
import { rejectSchema, type ApplicationDetail, type RejectValues } from "../../schemas/application-schemas";

type Props = { application: ApplicationDetail; open: boolean; onOpenChange: (open: boolean) => void };

export function RejectDialog({ application, open, onOpenChange }: Props) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">{open ? <RejectForm application={application} onDone={() => onOpenChange(false)} /> : null}</DialogContent>
    </Dialog>
  );
}

function RejectForm({ application, onDone }: { application: ApplicationDetail; onDone: () => void }) {
  const reject = useRejectApplication(application.id);
  const form = useForm<RejectValues>({ resolver: zodResolver(rejectSchema), defaultValues: { reason: "" } });
  const reasonError = form.formState.errors.reason?.message;

  const submit = form.handleSubmit(({ reason }) => reject.mutate(reason, { onSuccess: onDone }));

  return (
    <form onSubmit={submit} noValidate className="grid gap-4">
      <DialogHeader>
        <DialogTitle>Reject this application?</DialogTitle>
        <DialogDescription>
          {application.driver.fullName}&apos;s application <span className="font-mono">{application.reference}</span> will be
          closed. This can&apos;t be undone; the driver will need to submit a new application.
        </DialogDescription>
      </DialogHeader>

      <FormField id="reject-reason" label="Reason for rejection" error={reasonError} hint="The driver will see this reason.">
        <Textarea
          {...fieldAria("reject-reason", reasonError)}
          rows={4}
          autoFocus
          placeholder="e.g. The driver's license has expired and a non-professional license can't be used for public transport."
          {...form.register("reason")}
        />
      </FormField>

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onDone}>
          Cancel
        </Button>
        <Button type="submit" variant="destructive-solid" disabled={reject.isPending}>
          {reject.isPending ? <Loader2 className="animate-spin" aria-hidden /> : <X aria-hidden />}
          Reject application
        </Button>
      </DialogFooter>
    </form>
  );
}
