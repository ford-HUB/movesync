"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2, Plus, Send, Trash2 } from "lucide-react";
import { Controller, useFieldArray, useForm } from "react-hook-form";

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
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

import { CORRECTABLE_FIELDS, DOCUMENT_LABELS } from "../../constants/application-labels";
import { useRequestCorrections } from "../../hooks/use-application-mutations";
import {
  correctionsSchema,
  DOCUMENT_TYPES,
  type ApplicationDetail,
  type CorrectionsValues,
} from "../../schemas/application-schemas";

type Props = { application: ApplicationDetail; open: boolean; onOpenChange: (open: boolean) => void };

const FIELD_OPTIONS = Object.entries(CORRECTABLE_FIELDS).map(([key, label]) => ({ value: `field:${key}`, label }));
const DOCUMENT_OPTIONS = DOCUMENT_TYPES.map((type) => ({ value: `document:${type}`, label: DOCUMENT_LABELS[type] }));

function initialItems(application: ApplicationDetail): CorrectionsValues["items"] {
  const flagged = application.documents
    .filter((document) => document.status === "invalid" || document.status === "correction_required")
    .map((document) => ({ target: `document:${document.type}`, reason: document.statusReason ?? "" }));
  const missing = application.missingDocuments.map((document) => ({
    target: `document:${document.type}`,
    reason: `Upload your ${document.label.toLowerCase()}.`,
  }));
  const items = [...flagged, ...missing];
  return items.length > 0 ? items : [{ target: "", reason: "" }];
}

export function RequestCorrectionsDialog({ application, open, onOpenChange }: Props) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92svh] overflow-y-auto sm:max-w-2xl">
        {open ? <CorrectionsForm application={application} onDone={() => onOpenChange(false)} /> : null}
      </DialogContent>
    </Dialog>
  );
}

function CorrectionsForm({ application, onDone }: { application: ApplicationDetail; onDone: () => void }) {
  const request = useRequestCorrections(application.id);
  const form = useForm<CorrectionsValues>({
    resolver: zodResolver(correctionsSchema),
    defaultValues: { items: initialItems(application) },
  });
  const { fields, append, remove } = useFieldArray({ control: form.control, name: "items" });
  const { errors } = form.formState;
  const listError = errors.items?.root?.message ?? errors.items?.message;

  const submit = form.handleSubmit(({ items }) =>
    request.mutate(
      items.map(({ target, reason }) => {
        const [targetType, key] = target.split(":") as ["field" | "document", string];
        return { targetType, target: key, reason };
      }),
      { onSuccess: onDone },
    ),
  );

  return (
    <form onSubmit={submit} noValidate className="grid gap-4">
      <DialogHeader>
        <DialogTitle>Request corrections</DialogTitle>
        <DialogDescription>
          List each field or document the driver needs to fix. The application moves to{" "}
          <span className="font-semibold text-foreground">Corrections Requested</span> until the driver resubmits.
        </DialogDescription>
      </DialogHeader>

      <ol className="grid gap-3">
        {fields.map((field, index) => {
          const targetError = errors.items?.[index]?.target?.message;
          const reasonError = errors.items?.[index]?.reason?.message;
          return (
            <li key={field.id} className="grid gap-3 rounded-xl border p-3 sm:grid-cols-[220px_1fr_auto]">
              <FormField id={`correction-target-${index}`} label={`Item ${index + 1}: what to correct`} error={targetError}>
                <Controller
                  control={form.control}
                  name={`items.${index}.target`}
                  render={({ field: control }) => (
                    <Select value={control.value} onValueChange={control.onChange}>
                      <SelectTrigger {...fieldAria(`correction-target-${index}`, targetError)} className="w-full">
                        <SelectValue placeholder="Select field or document" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectGroup>
                          <SelectLabel>Documents</SelectLabel>
                          {DOCUMENT_OPTIONS.map((option) => (
                            <SelectItem key={option.value} value={option.value}>
                              {option.label}
                            </SelectItem>
                          ))}
                        </SelectGroup>
                        <SelectGroup>
                          <SelectLabel>Information</SelectLabel>
                          {FIELD_OPTIONS.map((option) => (
                            <SelectItem key={option.value} value={option.value}>
                              {option.label}
                            </SelectItem>
                          ))}
                        </SelectGroup>
                      </SelectContent>
                    </Select>
                  )}
                />
              </FormField>
              <FormField id={`correction-reason-${index}`} label="Reason" error={reasonError}>
                <Textarea
                  {...fieldAria(`correction-reason-${index}`, reasonError)}
                  rows={2}
                  placeholder="Explain what's wrong and what to submit instead"
                  {...form.register(`items.${index}.reason`)}
                />
              </FormField>
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                className="self-end"
                onClick={() => remove(index)}
                disabled={fields.length === 1}
                aria-label={`Remove item ${index + 1}`}
              >
                <Trash2 />
              </Button>
            </li>
          );
        })}
      </ol>

      {listError ? (
        <p role="alert" className="text-sm font-medium text-destructive-strong">
          {listError}
        </p>
      ) : null}

      <Button type="button" variant="outline" size="sm" className="justify-self-start" onClick={() => append({ target: "", reason: "" })} disabled={fields.length >= 20}>
        <Plus aria-hidden />
        Add another item
      </Button>

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onDone}>
          Cancel
        </Button>
        <Button type="submit" disabled={request.isPending}>
          {request.isPending ? <Loader2 className="animate-spin" aria-hidden /> : <Send aria-hidden />}
          Send correction request
        </Button>
      </DialogFooter>
    </form>
  );
}
