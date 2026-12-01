"use client";

import { ArrowLeft, Ban, Loader2 } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";

import { PageHeader } from "@/components/layout/page-header";
import { MapCanvas, type MapLine, type MapPoint } from "@/components/map/map-canvas";
import { useMapColors } from "@/components/map/use-map-colors";
import { ErrorState } from "@/components/shared/error-state";
import { FormField } from "@/components/shared/form-field";
import { KeyValueList } from "@/components/shared/key-value-list";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { ROUTES } from "@/config/routes";
import { useTripLive } from "@/features/live-fleet/hooks/use-live-fleet";
import { formatDateTime, formatDistance, formatDuration } from "@/lib/format";
import { OCCUPANCY_LABELS, TRACKING_LABELS, TRIP_STATUS_LABELS, VEHICLE_TYPE_LABELS } from "@/lib/transit/transit-labels";

import { useCancelTrip, useTripDetail } from "../hooks/use-trips";

export function TripDetailView({ id }: { id: string }) {
  const colors = useMapColors();
  const trip = useTripDetail(id);
  const live = useTripLive(id);
  const cancel = useCancelTrip(id);
  const [cancelling, setCancelling] = useState(false);
  const [reason, setReason] = useState("");

  const lines = useMemo<MapLine[]>(
    () =>
      live.data
        ? [
            { id: "traveled", path: live.data.traveledPath, color: colors.info, width: 4 },
            { id: "predicted", path: live.data.predictedPath, color: colors.info, width: 4, dashed: true },
          ]
        : [],
    [live.data, colors.info],
  );
  const points = useMemo<MapPoint[]>(
    () =>
      live.data?.vehicle.position
        ? [{ id: "vehicle", position: live.data.vehicle.position, kind: "vehicle", color: colors.success, label: live.data.vehicle.plateNumber }]
        : [],
    [live.data, colors.success],
  );

  if (trip.error && !trip.data) return <ErrorState title="Couldn't load this trip" error={trip.error} onRetry={() => void trip.refetch()} />;
  if (!trip.data) return <Skeleton className="h-96 w-full rounded-2xl" />;
  const data = trip.data;

  return (
    <>
      <PageHeader
        leading={
          <Button asChild variant="ghost" size="icon" aria-label="Back to trips">
            <Link href={ROUTES.trips}>
              <ArrowLeft aria-hidden />
            </Link>
          </Button>
        }
        title={
          <span className="flex flex-wrap items-center gap-2">
            Trip #{data.number}
            <StatusBadge {...TRIP_STATUS_LABELS[data.status]} />
          </span>
        }
        description={`${data.route.code} · ${data.route.name} · ${data.driver.fullName}`}
        actions={
          data.status === "active" ? (
            <Button variant="destructive-outline" onClick={() => setCancelling(true)}>
              <Ban aria-hidden />
              Cancel trip
            </Button>
          ) : null
        }
      />
      <div className="grid gap-4 xl:grid-cols-[22rem_1fr]">
        <Card className="gap-3 p-5">
          <KeyValueList
            items={[
              { label: "Vehicle", value: `${VEHICLE_TYPE_LABELS[data.vehicle.type]} • ${data.vehicle.plateNumber}` },
              { label: "Driver", value: <Link className="text-primary-strong hover:underline" href={ROUTES.driver(data.driver.id)}>{data.driver.fullName}</Link> },
              { label: "Route", value: `${data.route.origin} → ${data.route.destination}` },
              { label: "Started", value: formatDateTime(data.startedAt) },
              { label: "Ended", value: formatDateTime(data.endedAt) },
              { label: "Duration", value: formatDuration(data.durationSeconds) },
              { label: "Distance", value: formatDistance(data.distanceMeters) },
              { label: "Final occupancy", value: <StatusBadge {...OCCUPANCY_LABELS[data.occupancy]} /> },
              { label: "Peak occupancy", value: <StatusBadge {...OCCUPANCY_LABELS[data.peakOccupancy]} /> },
              { label: "GPS", value: <StatusBadge {...TRACKING_LABELS[data.trackingStatus]} /> },
              { label: "End reason", value: data.endReason ?? "—" },
            ]}
          />
          {data.offRoute ? <StatusBadge label="Off route" tone="destructive" /> : null}
        </Card>
        <MapCanvas className="h-[34rem]" lines={lines} points={points} fitKey={live.data ? id : undefined} />
      </div>
      <Dialog open={cancelling} onOpenChange={setCancelling}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Cancel trip #{data.number}?</DialogTitle>
            <DialogDescription>The vehicle disappears from the commuter map and the driver&apos;s trip ends.</DialogDescription>
          </DialogHeader>
          <FormField id="cancel-reason" label="Reason">
            <Textarea id="cancel-reason" rows={3} value={reason} onChange={(event) => setReason(event.target.value)} />
          </FormField>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCancelling(false)}>
              Keep trip
            </Button>
            <Button
              variant="destructive-solid"
              disabled={reason.trim().length < 5 || cancel.isPending}
              onClick={() => cancel.mutate(reason.trim(), { onSuccess: () => setCancelling(false) })}
            >
              {cancel.isPending ? <Loader2 className="animate-spin" aria-hidden /> : null}
              Cancel trip
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
