"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Box, Check, Loader2, Maximize2 } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";

import { ErrorState } from "@/components/shared/error-state";
import { fieldAria, FormField } from "@/components/shared/form-field";
import { PlyModelViewer } from "@/components/shared/ply-model-viewer";
import { StatusBadge, type StatusTone } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { formatDateTime, formatFileSize } from "@/lib/format";

import { useReviewVehicleModel, useVehicleModel } from "../hooks/use-vehicles";
import { modelDecisionSchema, type ModelDecisionValues, type VehicleModelFile } from "../schemas/vehicle-schemas";
import { vehiclesService } from "../services/vehicles-service";

const STATUS_META: Record<VehicleModelFile["status"], { label: string; tone: StatusTone }> = {
  pending_verification: { label: "Waiting for review", tone: "warning" },
  verified: { label: "Live on the map", tone: "success" },
  invalid: { label: "Rejected", tone: "destructive" },
  correction_required: { label: "Needs correction", tone: "warning" },
};

const DECISION_COPY = {
  invalid: {
    title: "Reject this 3D model",
    description: "Use this when the model isn't this vehicle or can't be used. The vehicle keeps its current model.",
    action: "Reject model",
  },
  correction_required: {
    title: "Ask for a corrected 3D model",
    description: "The driver is asked to upload a fixed model from My Vehicle. The vehicle keeps its current model meanwhile.",
    action: "Ask for correction",
  },
} as const;

type Decision = { model: VehicleModelFile; status: keyof typeof DECISION_COPY };

export function VehicleModelCard({ vehicleId, plateNumber }: { vehicleId: string; plateNumber: string }) {
  const state = useVehicleModel(vehicleId);
  const review = useReviewVehicleModel(vehicleId);
  const [preview, setPreview] = useState<VehicleModelFile | null>(null);
  const [decision, setDecision] = useState<Decision | null>(null);

  const submission = state.data?.submission ?? null;
  const reviewable = submission && (submission.status === "pending_verification" || submission.status === "correction_required");

  return (
    <Card className="mt-4 gap-3 p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-base font-semibold">3D model</h2>
        {submission?.status === "pending_verification" ? <StatusBadge label="New model to review" tone="warning" /> : null}
      </div>
      <p className="text-sm text-muted-foreground">
        Commuters see this model for {plateNumber} on the live map, with the occupancy ring under it. Without an approved model the app shows the
        standard model for the vehicle type.
      </p>

      {state.error && !state.data ? (
        <ErrorState title="Couldn't load the 3D model" error={state.error} onRetry={() => void state.refetch()} />
      ) : !state.data ? (
        <Skeleton className="h-24 w-full rounded-xl" />
      ) : (
        <div className="grid gap-3 lg:grid-cols-2">
          <ModelSlot
            title="Live model"
            model={state.data.active}
            empty="No approved model. The standard model for this vehicle type is shown."
            onPreview={setPreview}
          />
          <ModelSlot title="Submitted by the driver" model={submission} empty="No new model waiting for review." onPreview={setPreview}>
            {reviewable ? (
              <div className="flex flex-wrap gap-2">
                <Button
                  disabled={review.isPending}
                  onClick={() => review.mutate({ modelId: submission.id, status: "verified", reason: "" })}
                >
                  {review.isPending ? <Loader2 className="animate-spin" aria-hidden /> : <Check aria-hidden />}
                  Approve
                </Button>
                <Button variant="outline" disabled={review.isPending} onClick={() => setDecision({ model: submission, status: "correction_required" })}>
                  Needs correction
                </Button>
                <Button
                  variant="destructive-outline"
                  disabled={review.isPending}
                  onClick={() => setDecision({ model: submission, status: "invalid" })}
                >
                  Reject
                </Button>
              </div>
            ) : null}
          </ModelSlot>
        </div>
      )}

      <Dialog open={preview !== null} onOpenChange={(open) => !open && setPreview(null)}>
        <DialogContent className="flex max-h-[92svh] flex-col gap-4 sm:max-w-4xl">
          {preview ? (
            <>
              <DialogHeader>
                <DialogTitle className="flex flex-wrap items-center gap-2">
                  3D model · {plateNumber}
                  <StatusBadge {...STATUS_META[preview.status]} />
                </DialogTitle>
                <DialogDescription>
                  {preview.fileName} · {formatFileSize(preview.sizeBytes)} · Uploaded {formatDateTime(preview.uploadedAt)}. Drag to rotate, scroll to
                  zoom.
                </DialogDescription>
              </DialogHeader>
              <PlyModelViewer
                cacheKey={preview.id}
                load={() => vehiclesService.modelFile(preview.id)}
                label={`3D model of ${plateNumber}`}
                className="h-[60svh]"
              />
            </>
          ) : null}
        </DialogContent>
      </Dialog>

      <Dialog open={decision !== null} onOpenChange={(open) => !open && setDecision(null)}>
        <DialogContent className="sm:max-w-lg">
          {decision ? (
            <DecisionForm
              key={`${decision.model.id}-${decision.status}`}
              decision={decision}
              pending={review.isPending}
              onSubmit={(values) => review.mutate({ ...values, modelId: decision.model.id }, { onSuccess: () => setDecision(null) })}
              onClose={() => setDecision(null)}
            />
          ) : null}
        </DialogContent>
      </Dialog>
    </Card>
  );
}

function ModelSlot({
  title,
  model,
  empty,
  onPreview,
  children,
}: {
  title: string;
  model: VehicleModelFile | null;
  empty: string;
  onPreview: (model: VehicleModelFile) => void;
  children?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-3 rounded-xl border p-4">
      <p className="text-sm font-semibold">{title}</p>
      {model ? (
        <>
          <div className="flex items-start gap-3">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-lg bg-muted">
              <Box aria-hidden className="size-5 text-muted-foreground" />
            </span>
            <div className="min-w-0 flex-1 space-y-1">
              <p className="truncate text-sm font-medium">{model.fileName}</p>
              <p className="text-xs text-muted-foreground">
                {formatFileSize(model.sizeBytes)} · Uploaded {formatDateTime(model.uploadedAt)}
              </p>
              <StatusBadge {...STATUS_META[model.status]} />
            </div>
            <Button variant="outline" size="sm" onClick={() => onPreview(model)}>
              <Maximize2 aria-hidden />
              Preview
            </Button>
          </div>
          {model.statusReason ? (
            <p className="rounded-lg bg-muted px-3 py-2 text-sm">
              <span className="font-semibold">Reviewer note:</span> {model.statusReason}
            </p>
          ) : null}
          {children}
        </>
      ) : (
        <p className="text-sm text-muted-foreground">{empty}</p>
      )}
    </div>
  );
}

function DecisionForm({
  decision,
  pending,
  onSubmit,
  onClose,
}: {
  decision: Decision;
  pending: boolean;
  onSubmit: (values: ModelDecisionValues) => void;
  onClose: () => void;
}) {
  const copy = DECISION_COPY[decision.status];
  const form = useForm<ModelDecisionValues>({
    resolver: zodResolver(modelDecisionSchema),
    defaultValues: { status: decision.status, reason: "" },
  });
  const reasonError = form.formState.errors.reason?.message;

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} noValidate className="grid gap-4">
      <DialogHeader>
        <DialogTitle>{copy.title}</DialogTitle>
        <DialogDescription>{copy.description}</DialogDescription>
      </DialogHeader>
      <FormField id="model-reason" label="Reason" error={reasonError} hint="The driver sees this reason in the app.">
        <Textarea
          {...fieldAria("model-reason", reasonError)}
          rows={4}
          autoFocus
          placeholder="e.g. The model is missing the roof. Scan the whole vehicle again."
          {...form.register("reason")}
        />
      </FormField>
      <DialogFooter>
        <Button type="button" variant="outline" onClick={onClose}>
          Cancel
        </Button>
        <Button type="submit" variant={decision.status === "invalid" ? "destructive-solid" : "default"} disabled={pending}>
          {pending ? <Loader2 className="animate-spin" aria-hidden /> : null}
          {copy.action}
        </Button>
      </DialogFooter>
    </form>
  );
}
