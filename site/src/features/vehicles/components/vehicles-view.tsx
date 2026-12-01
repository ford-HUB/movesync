"use client";

import { Bus, Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { PageHeader } from "@/components/layout/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { SimplePager } from "@/components/shared/simple-pager";
import { StatusBadge } from "@/components/shared/status-badge";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ROUTES } from "@/config/routes";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { VEHICLE_TYPE_LABELS } from "@/lib/transit/transit-labels";
import { VEHICLE_TYPES } from "@/lib/transit/transit-schemas";

import { useVehicles } from "../hooks/use-vehicles";
import { VEHICLE_STATUS_LABELS, VEHICLE_STATUSES, type VehicleFilters } from "../schemas/vehicle-schemas";

export function VehiclesView() {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [type, setType] = useState<VehicleFilters["type"]>("all");
  const [status, setStatus] = useState<VehicleFilters["status"]>("all");
  const [page, setPage] = useState(1);
  const debounced = useDebouncedValue(search, 300);
  const vehicles = useVehicles({ search: debounced, type, status, page });

  return (
    <>
      <PageHeader title="Vehicles" description="Registered vehicles, their verified capacity and assigned route." />
      <Card className="gap-4 p-4">
        <div className="flex flex-col gap-3 md:flex-row md:items-center">
          <div className="relative md:max-w-sm md:flex-1">
            <Search aria-hidden className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(event) => {
                setSearch(event.target.value);
                setPage(1);
              }}
              placeholder="Search plate, driver, or route..."
              aria-label="Search vehicles"
              className="pl-9"
            />
          </div>
          <Select
            value={type}
            onValueChange={(value) => {
              setType(value as VehicleFilters["type"]);
              setPage(1);
            }}
          >
            <SelectTrigger aria-label="Vehicle type" className="md:w-48">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All vehicle types</SelectItem>
              {VEHICLE_TYPES.map((value) => (
                <SelectItem key={value} value={value}>
                  {VEHICLE_TYPE_LABELS[value]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select
            value={status}
            onValueChange={(value) => {
              setStatus(value as VehicleFilters["status"]);
              setPage(1);
            }}
          >
            <SelectTrigger aria-label="Status" className="md:w-44">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All statuses</SelectItem>
              {VEHICLE_STATUSES.map((value) => (
                <SelectItem key={value} value={value}>
                  {VEHICLE_STATUS_LABELS[value].label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {vehicles.error && !vehicles.data ? (
          <ErrorState title="Couldn't load vehicles" error={vehicles.error} onRetry={() => void vehicles.refetch()} />
        ) : vehicles.data?.items.length === 0 ? (
          <EmptyState
            icon={Bus}
            title="No vehicles found"
            description="Vehicles are added automatically when a driver registration is approved."
          />
        ) : (
          <>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Vehicle</TableHead>
                  <TableHead>Driver</TableHead>
                  <TableHead>Route</TableHead>
                  <TableHead className="text-right">Capacity</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {vehicles.isLoading
                  ? Array.from({ length: 5 }, (_, index) => (
                      <TableRow key={index}>
                        <TableCell colSpan={5}>
                          <Skeleton className="h-6 w-full" />
                        </TableCell>
                      </TableRow>
                    ))
                  : vehicles.data?.items.map((vehicle) => (
                      <TableRow
                        key={vehicle.id}
                        tabIndex={0}
                        className="cursor-pointer"
                        onClick={() => router.push(ROUTES.vehicle(vehicle.id))}
                        onKeyDown={(event) => {
                          if (event.key === "Enter") router.push(ROUTES.vehicle(vehicle.id));
                        }}
                      >
                        <TableCell>
                          <p className="font-medium">
                            {VEHICLE_TYPE_LABELS[vehicle.type]} • {vehicle.plateNumber}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {vehicle.make} {vehicle.model}
                            {vehicle.color ? ` · ${vehicle.color}` : ""}
                          </p>
                        </TableCell>
                        <TableCell>{vehicle.driver.fullName}</TableCell>
                        <TableCell>
                          {vehicle.route ? (
                            `${vehicle.route.code} · ${vehicle.route.name}`
                          ) : (
                            <span className="text-muted-foreground">Not assigned</span>
                          )}
                        </TableCell>
                        <TableCell className="text-right">
                          <span className="tabular-nums">{vehicle.capacity}</span>
                          {vehicle.capacityVerified ? null : (
                            <StatusBadge label="Unverified" tone="warning" className="ml-2" />
                          )}
                        </TableCell>
                        <TableCell>
                          <span className="flex flex-wrap gap-1.5">
                            <StatusBadge {...VEHICLE_STATUS_LABELS[vehicle.status]} />
                            {vehicle.modelAwaitingReview ? <StatusBadge label="3D model to review" tone="info" /> : null}
                          </span>
                        </TableCell>
                      </TableRow>
                    ))}
              </TableBody>
            </Table>
            {vehicles.data ? <SimplePager {...vehicles.data} noun="vehicles" onPageChange={setPage} /> : null}
          </>
        )}
      </Card>
    </>
  );
}
