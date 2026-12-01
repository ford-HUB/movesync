"use client";

import { ArrowLeft, Loader2, MapPinned, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { PageHeader } from "@/components/layout/page-header";
import { ErrorState } from "@/components/shared/error-state";
import { KeyValueList } from "@/components/shared/key-value-list";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ROUTES } from "@/config/routes";
import { useRoutes } from "@/features/routes/hooks/use-routes";
import { ApiError } from "@/lib/api/api-error";
import { formatDate, formatDateTime } from "@/lib/format";
import { VEHICLE_TYPE_LABELS } from "@/lib/transit/transit-labels";
import type { VehicleType } from "@/lib/transit/transit-schemas";

import { useVehicleDetail, useVehicleMutation } from "../hooks/use-vehicles";
import { VEHICLE_STATUS_LABELS, VEHICLE_STATUSES, type VehicleDetail, type VehicleStatus } from "../schemas/vehicle-schemas";
import { vehiclesService } from "../services/vehicles-service";
import { VehicleModelCard } from "./vehicle-model-card";

const JEEPNEYS: VehicleType[] = ["jeepney", "modern_jeepney"];
const serves = (routeType: VehicleType, vehicleType: VehicleType) =>
  routeType === vehicleType || (JEEPNEYS.includes(routeType) && JEEPNEYS.includes(vehicleType));

const fieldErrors = (error: unknown) => (error instanceof ApiError ? error.errors.map((item) => item.message) : []);

export function VehicleDetailView({ id }: { id: string }) {
  const vehicle = useVehicleDetail(id);
  if (vehicle.error && !vehicle.data) {
    return <ErrorState title="Couldn't load this vehicle" error={vehicle.error} onRetry={() => void vehicle.refetch()} />;
  }
  if (!vehicle.data) return <Skeleton className="h-96 w-full rounded-2xl" />;
  return <VehicleDetailContent vehicle={vehicle.data} />;
}

function VehicleDetailContent({ vehicle }: { vehicle: VehicleDetail }) {
  const routes = useRoutes({ search: "", status: "active", vehicleType: "all" });
  const [capacity, setCapacity] = useState(String(vehicle.capacity));
  const [routeId, setRouteId] = useState(vehicle.route?.id ?? "");

  const setStatus = useVehicleMutation(vehicle.id, (status: VehicleStatus) => vehiclesService.update(vehicle.id, { status }), "Vehicle status updated");
  const verify = useVehicleMutation(vehicle.id, (value: number) => vehiclesService.verifyCapacity(vehicle.id, value), "Capacity verified");
  const assign = useVehicleMutation(
    vehicle.id,
    (value: string | null) => vehiclesService.assignRoute(vehicle.id, value),
    "Route assignment saved",
  );

  const eligible = (routes.data ?? []).filter((route) => serves(route.vehicleType, vehicle.type));
  const capacityNumber = Number(capacity);
  const capacityInvalid = !Number.isInteger(capacityNumber) || capacityNumber < 1;

  return (
    <>
      <PageHeader
        leading={
          <Button asChild variant="ghost" size="icon" aria-label="Back to vehicles">
            <Link href={ROUTES.vehicles}>
              <ArrowLeft aria-hidden />
            </Link>
          </Button>
        }
        title={
          <span className="flex flex-wrap items-center gap-2">
            {VEHICLE_TYPE_LABELS[vehicle.type]} • {vehicle.plateNumber}
            <StatusBadge {...VEHICLE_STATUS_LABELS[vehicle.status]} />
          </span>
        }
        description={`${vehicle.make} ${vehicle.model} · Driver: ${vehicle.driver.fullName}`}
        actions={
          <Select value={vehicle.status} onValueChange={(value) => setStatus.mutate(value as VehicleStatus)} disabled={setStatus.isPending}>
            <SelectTrigger aria-label="Vehicle status" className="w-44">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {VEHICLE_STATUSES.map((value) => (
                <SelectItem key={value} value={value}>
                  {VEHICLE_STATUS_LABELS[value].label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        }
      />

      <div className="grid gap-4 xl:grid-cols-3">
        <Card className="gap-3 p-5">
          <h2 className="text-base font-semibold">Vehicle details</h2>
          <KeyValueList
            items={[
              { label: "Vehicle type", value: VEHICLE_TYPE_LABELS[vehicle.type] },
              { label: "Plate number", value: vehicle.plateNumber },
              { label: "Model", value: `${vehicle.make} ${vehicle.model}` },
              { label: "Year", value: vehicle.year ?? "—" },
              { label: "Color", value: vehicle.color ?? "—" },
              {
                label: "Owner / Driver",
                value: (
                  <Link className="font-semibold text-primary-strong hover:underline" href={ROUTES.driver(vehicle.driver.id)}>
                    {vehicle.driver.fullName}
                  </Link>
                ),
              },
              { label: "Registered", value: formatDate(vehicle.createdAt) },
            ]}
          />
        </Card>

        <Card className="gap-3 p-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-semibold">Passenger capacity</h2>
            <StatusBadge label={vehicle.capacityVerified ? "Verified" : "Not verified"} tone={vehicle.capacityVerified ? "success" : "warning"} />
          </div>
          <p className="text-sm text-muted-foreground">
            The driver declared {vehicle.capacity} seats.{" "}
            {vehicle.maxCapacity ? `${VEHICLE_TYPE_LABELS[vehicle.type]} vehicles carry at most ${vehicle.maxCapacity}.` : null} Riders see occupancy
            against the verified number.
          </p>
          <form
            className="grid gap-2"
            onSubmit={(event) => {
              event.preventDefault();
              if (!capacityInvalid) verify.mutate(capacityNumber);
            }}
          >
            <Label htmlFor="verified-capacity">Verified capacity (seats)</Label>
            <div className="flex gap-2">
              <Input
                id="verified-capacity"
                inputMode="numeric"
                value={capacity}
                onChange={(event) => setCapacity(event.target.value.replace(/\D/g, ""))}
                aria-invalid={capacityInvalid || fieldErrors(verify.error).length > 0 || undefined}
              />
              <Button type="submit" disabled={capacityInvalid || verify.isPending}>
                {verify.isPending ? <Loader2 className="animate-spin" aria-hidden /> : <ShieldCheck aria-hidden />}
                Verify
              </Button>
            </div>
            {fieldErrors(verify.error).map((message) => (
              <p key={message} role="alert" className="text-xs font-medium text-destructive-strong">
                {message}
              </p>
            ))}
          </form>
        </Card>

        <Card className="gap-3 p-5">
          <h2 className="text-base font-semibold">Route assignment</h2>
          <p className="text-sm text-muted-foreground">
            {vehicle.route ? (
              <>
                Assigned to <span className="font-semibold text-foreground">{vehicle.route.code} · {vehicle.route.name}</span>.
              </>
            ) : (
              "No route assigned. The driver can't start trips until one is assigned."
            )}
          </p>
          <Label htmlFor="assign-route">Route</Label>
          <Select value={routeId} onValueChange={setRouteId}>
            <SelectTrigger id="assign-route" className="w-full">
              <SelectValue placeholder={routes.isLoading ? "Loading routes..." : "Select an active route"} />
            </SelectTrigger>
            <SelectContent>
              {eligible.map((route) => (
                <SelectItem key={route.id} value={route.id}>
                  {route.code} · {route.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {eligible.length === 0 && !routes.isLoading ? (
            <p className="text-xs text-muted-foreground">No active {VEHICLE_TYPE_LABELS[vehicle.type]} routes yet. Create one on the Routes page.</p>
          ) : null}
          {fieldErrors(assign.error).map((message) => (
            <p key={message} role="alert" className="text-xs font-medium text-destructive-strong">
              {message}
            </p>
          ))}
          <div className="flex flex-wrap gap-2">
            <Button
              disabled={!routeId || routeId === vehicle.route?.id || assign.isPending || vehicle.status !== "active"}
              onClick={() => assign.mutate(routeId)}
            >
              {assign.isPending ? <Loader2 className="animate-spin" aria-hidden /> : <MapPinned aria-hidden />}
              Assign route
            </Button>
            {vehicle.route ? (
              <Button variant="destructive-outline" disabled={assign.isPending} onClick={() => assign.mutate(null)}>
                Unassign
              </Button>
            ) : null}
          </div>
          {vehicle.status !== "active" ? <p className="text-xs text-muted-foreground">Only active vehicles can be assigned.</p> : null}
        </Card>
      </div>

      <VehicleModelCard vehicleId={vehicle.id} plateNumber={vehicle.plateNumber} />

      <Card className="mt-4 gap-3 p-5">
        <h2 className="text-base font-semibold">Assignment history</h2>
        {vehicle.assignments.length === 0 ? (
          <p className="text-sm text-muted-foreground">No route has been assigned to this vehicle yet.</p>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Route</TableHead>
                <TableHead>Assigned</TableHead>
                <TableHead>Until</TableHead>
                <TableHead>By</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {vehicle.assignments.map((assignment) => (
                <TableRow key={assignment.id}>
                  <TableCell>
                    {assignment.route.code} · {assignment.route.name}
                  </TableCell>
                  <TableCell>{formatDateTime(assignment.assignedAt)}</TableCell>
                  <TableCell>{assignment.unassignedAt ? formatDateTime(assignment.unassignedAt) : <StatusBadge label="Current" tone="success" />}</TableCell>
                  <TableCell>{assignment.assignedBy.fullName}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Card>
    </>
  );
}
