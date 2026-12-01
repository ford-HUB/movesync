"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Check, Loader2 } from "lucide-react";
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
import { ApiError } from "@/lib/api/api-error";

import { VEHICLE_TYPE_LABELS } from "../../constants/application-labels";
import { useApproveApplication } from "../../hooks/use-application-mutations";
import { approveSchema, type ApplicationDetail, type ApproveValues } from "../../schemas/application-schemas";

type Props = { application: ApplicationDetail; open: boolean; onOpenChange: (open: boolean) => void };

export function ApproveDialog({ application, open, onOpenChange }: Props) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">{open ? <ApproveForm application={application} onDone={() => onOpenChange(false)} /> : null}</DialogContent>
    </Dialog>
  );
}

function ApproveForm({ application, onDone }: { application: ApplicationDetail; onDone: () => void }) {
  const approve = useApproveApplication(application.id);
  const form = useForm<ApproveValues>({ resolver: zodResolver(approveSchema), defaultValues: { note: "" } });
  const noteError = form.formState.errors.note?.message;
  const blockers = approve.error instanceof ApiError && approve.error.status === 422 ? approve.error.errors : [];

  const submit = form.handleSubmit(({ note }) => approve.mutate(note, { onSuccess: onDone }));

  return (
    <form onSubmit={submit} noValidate className="grid gap-4">
      <DialogHeader>
        <DialogTitle>Approve this application?</DialogTitle>
        <DialogDescription>
          {application.driver.fullName} will be approved to operate {VEHICLE_TYPE_LABELS[application.vehicle.type].toLowerCase()}{" "}
          <span className="font-semibold text-foreground">{application.vehicle.plateNumber}</span>. The decision is recorded in the
          audit history with your name.
        </DialogDescription>
      </DialogHeader>

      {blockers.length > 0 ? (
        <div role="alert" className="rounded-xl border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive-strong">
          <p className="font-semibold">{approve.error?.message}</p>
          <ul className="mt-1 list-disc pl-5">
            {blockers.map((blocker) => (
              <li key={blocker.message}>{blocker.message}</li>
            ))}
          </ul>
        </div>
      ) : null}

      <FormField id="approve-note" label="Approval note (optional)" error={noteError}>
        <Textarea {...fieldAria("approve-note", noteError)} rows={3} placeholder="Anything other reviewers should know" {...form.register("note")} />
      </FormField>

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onDone}>
          Cancel
        </Button>
        <Button type="submit" disabled={approve.isPending}>
          {approve.isPending ? <Loader2 className="animate-spin" aria-hidden /> : <Check aria-hidden />}
          Approve application
        </Button>
      </DialogFooter>
    </form>
  );
}
