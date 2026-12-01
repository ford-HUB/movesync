"use client";

import { ArrowLeft, Ban, Loader2, RotateCcw } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { PageHeader } from "@/components/layout/page-header";
import { ErrorState } from "@/components/shared/error-state";
import { FormField } from "@/components/shared/form-field";
import { KeyValueList } from "@/components/shared/key-value-list";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { ROUTES } from "@/config/routes";
import { SUBSCRIPTION_STATE_LABELS } from "@/features/subscriptions/schemas/subscription-schemas";
import { formatDate, formatDateTime, formatDistance, formatDuration } from "@/lib/format";
import { TRIP_STATUS_LABELS, VEHICLE_TYPE_LABELS } from "@/lib/transit/transit-labels";

import { useDriverDetail, useSetDriverStatus } from "../hooks/use-drivers";
import type { DriverDetail } from "../schemas/driver-schemas";

export function DriverDetailView({ id }: { id: string }) {
  const driver = useDriverDetail(id);
  if (driver.error && !driver.data) {
    return <ErrorState title="Couldn't load this driver" error={driver.error} onRetry={() => void driver.refetch()} />;
  }
  if (!driver.data) return <Skeleton className="h-96 w-full rounded-2xl" />;
  return <DriverDetailContent driver={driver.data} />;
}

function DriverDetailContent({ driver }: { driver: DriverDetail }) {
  const [suspending, setSuspending] = useState(false);
  const [reason, setReason] = useState("");
  const setStatus = useSetDriverStatus(driver.id);
  const reasonValid = reason.trim().length >= 5;

  return (
    <>
      <PageHeader
        leading={
          <Button asChild variant="ghost" size="icon" aria-label="Back to drivers">
            <Link href={ROUTES.drivers}>
              <ArrowLeft aria-hidden />
            </Link>
          </Button>
        }
        title={
          <span className="flex flex-wrap items-center gap-2">
            {driver.fullName}
            <StatusBadge label={driver.status === "active" ? "Active" : "Suspended"} tone={driver.status === "active" ? "success" : "destructive"} />
            {driver.onTrip ? <StatusBadge label="On Duty" tone="success" /> : null}
          </span>
        }
        description={`Driver since ${formatDate(driver.createdAt)} · ${driver.totalTrips} trip${driver.totalTrips === 1 ? "" : "s"}`}
        actions={
          driver.status === "active" ? (
            <Button variant="destructive-outline" onClick={() => setSuspending(true)}>
              <Ban aria-hidden />
              Suspend driver
            </Button>
          ) : (
            <Button disabled={setStatus.isPending} onClick={() => setStatus.mutate({ status: "active" })}>
              {setStatus.isPending ? <Loader2 className="animate-spin" aria-hidden /> : <RotateCcw aria-hidden />}
              Reactivate
            </Button>
          )
        }
      />
      <div className="grid gap-4 xl:grid-cols-3">
        <Card className="gap-3 p-5">
          <h2 className="text-base font-semibold">Personal information</h2>
          <KeyValueList
            items={[
              { label: "Phone", value: driver.phone ?? "—" },
              { label: "Email", value: driver.email ?? "—" },
              { label: "Date of birth", value: formatDate(driver.birthDate) },
              {
                label: "Registration",
                value: driver.application ? (
                  <Link className="text-primary-strong hover:underline" href={ROUTES.application(driver.application.id)}>
                    #{driver.application.number} · {driver.application.status.replace(/_/g, " ")}
                  </Link>
                ) : (
                  "Not submitted"
                ),
              },
            ]}
          />
        </Card>
        <Card className="gap-3 p-5">
          <h2 className="text-base font-semibold">Vehicle & route</h2>
          {driver.vehicle ? (
            <KeyValueList
              items={[
                {
                  label: "Vehicle",
                  value: (
                    <Link className="text-primary-strong hover:underline" href={ROUTES.vehicle(driver.vehicle.id)}>
                      {VEHICLE_TYPE_LABELS[driver.vehicle.type]} • {driver.vehicle.plateNumber}
                    </Link>
                  ),
                },
                { label: "Capacity", value: `${driver.vehicle.capacity} seats` },
                { label: "Assigned route", value: driver.vehicle.route ? `${driver.vehicle.route.code} · ${driver.vehicle.route.name}` : "Not assigned" },
              ]}
            />
          ) : (
            <p className="text-sm text-muted-foreground">No approved vehicle yet.</p>
          )}
        </Card>
        <Card className="gap-3 p-5">
          <h2 className="text-base font-semibold">Subscription</h2>
          {driver.subscription ? (
            <KeyValueList
              items={[
                { label: "Plan", value: driver.subscription.plan.name },
                { label: "Status", value: <StatusBadge {...SUBSCRIPTION_STATE_LABELS[driver.subscription.state]} /> },
                { label: "Billing period", value: `${formatDate(driver.subscription.startsAt)} – ${formatDate(driver.subscription.endsAt)}` },
              ]}
            />
          ) : (
            <p className="text-sm text-muted-foreground">
              No subscription. The driver can&apos;t start trips.{" "}
              <Link className="font-semibold text-primary-strong hover:underline" href={ROUTES.subscriptions}>
                Assign one
              </Link>
            </p>
          )}
        </Card>
      </div>
      <Card className="mt-4 gap-3 p-5">
        <h2 className="text-base font-semibold">Recent trips</h2>
        {driver.recentTrips.length === 0 ? (
          <p className="text-sm text-muted-foreground">No trips yet.</p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Trip</TableHead>
                <TableHead>Route</TableHead>
                <TableHead>Started</TableHead>
                <TableHead className="text-right">Duration</TableHead>
                <TableHead className="text-right">Distance</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {driver.recentTrips.map((trip) => (
                <TableRow key={trip.id}>
                  <TableCell>
                    <Link className="font-mono text-primary-strong hover:underline" href={ROUTES.trip(trip.id)}>
                      #{trip.number}
                    </Link>
                  </TableCell>
                  <TableCell>
                    {trip.route.code} · {trip.route.name}
                  </TableCell>
                  <TableCell>{formatDateTime(trip.startedAt)}</TableCell>
                  <TableCell className="text-right">{formatDuration(trip.durationSeconds)}</TableCell>
                  <TableCell className="text-right">{formatDistance(trip.distanceMeters)}</TableCell>
                  <TableCell>
                    <StatusBadge {...TRIP_STATUS_LABELS[trip.status]} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Card>

      <Dialog open={suspending} onOpenChange={setSuspending}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Suspend {driver.fullName}?</DialogTitle>
            <DialogDescription>
              The driver is signed out, can&apos;t start trips, and {driver.onTrip ? "their active trip is cancelled now" : "can't use the driver app"} until
              reactivated.
            </DialogDescription>
          </DialogHeader>
          <FormField id="suspend-reason" label="Reason" error={reason && !reasonValid ? "Give a reason of at least 5 characters" : undefined}>
            <Textarea id="suspend-reason" rows={3} value={reason} onChange={(event) => setReason(event.target.value)} />
          </FormField>
          <DialogFooter>
            <Button variant="outline" onClick={() => setSuspending(false)}>
              Cancel
            </Button>
            <Button
              variant="destructive-solid"
              disabled={!reasonValid || setStatus.isPending}
              onClick={() =>
                setStatus.mutate(
                  { status: "suspended", reason: reason.trim() },
                  {
                    onSuccess: () => {
                      setSuspending(false);
                      setReason("");
                    },
                  },
                )
              }
            >
              {setStatus.isPending ? <Loader2 className="animate-spin" aria-hidden /> : <Ban aria-hidden />}
              Suspend
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
