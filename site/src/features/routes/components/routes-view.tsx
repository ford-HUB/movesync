"use client";

import { MapPinned, Plus, Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { PageHeader } from "@/components/layout/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ROUTES } from "@/config/routes";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { formatDistance } from "@/lib/format";
import { VEHICLE_TYPE_LABELS } from "@/lib/transit/transit-labels";
import { VEHICLE_TYPES } from "@/lib/transit/transit-schemas";

import { useRoutes } from "../hooks/use-routes";
import type { RouteFilters } from "../schemas/route-schemas";
import { RouteFormDialog } from "./route-form-dialog";

export function RoutesView() {
  const router = useRouter();
  const [creating, setCreating] = useState(false);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<RouteFilters["status"]>("all");
  const [vehicleType, setVehicleType] = useState<RouteFilters["vehicleType"]>("all");
  const debounced = useDebouncedValue(search, 300);
  const routes = useRoutes({ search: debounced, status, vehicleType });
  const isFiltered = Boolean(debounced) || status !== "all" || vehicleType !== "all";

  return (
    <>
      <PageHeader
        title="Routes"
        description="Create and manage transportation routes, their stops and their path."
        actions={
          <Button onClick={() => setCreating(true)}>
            <Plus aria-hidden />
            Create Route
          </Button>
        }
      />
      <Card className="gap-4 p-4">
        <div className="flex flex-col gap-3 md:flex-row md:items-center">
          <div className="relative md:max-w-sm md:flex-1">
            <Search aria-hidden className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search route or destination..."
              aria-label="Search routes"
              className="pl-9"
            />
          </div>
          <Select value={status} onValueChange={(value) => setStatus(value as RouteFilters["status"])}>
            <SelectTrigger aria-label="Status" className="md:w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All statuses</SelectItem>
              <SelectItem value="active">Active</SelectItem>
              <SelectItem value="inactive">Inactive</SelectItem>
            </SelectContent>
          </Select>
          <Select value={vehicleType} onValueChange={(value) => setVehicleType(value as RouteFilters["vehicleType"])}>
            <SelectTrigger aria-label="Vehicle type" className="md:w-48">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All vehicle types</SelectItem>
              {VEHICLE_TYPES.map((type) => (
                <SelectItem key={type} value={type}>
                  {VEHICLE_TYPE_LABELS[type]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {routes.error && !routes.data ? (
          <ErrorState title="Couldn't load routes" error={routes.error} onRetry={() => void routes.refetch()} />
        ) : routes.data?.length === 0 ? (
          <EmptyState
            icon={MapPinned}
            title={isFiltered ? "No routes match these filters" : "No routes yet"}
            description={isFiltered ? "Try a different search or filter." : "Create the first route, then add its stops and path on the map."}
            action={
              isFiltered ? undefined : (
                <Button onClick={() => setCreating(true)}>
                  <Plus aria-hidden />
                  Create Route
                </Button>
              )
            }
          />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Route Name</TableHead>
                <TableHead>Origin</TableHead>
                <TableHead>Destination</TableHead>
                <TableHead className="text-right">Distance</TableHead>
                <TableHead className="text-right">Stops</TableHead>
                <TableHead className="text-right">Vehicles</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {routes.isLoading
                ? Array.from({ length: 5 }, (_, index) => (
                    <TableRow key={index}>
                      <TableCell colSpan={7}>
                        <Skeleton className="h-6 w-full" />
                      </TableCell>
                    </TableRow>
                  ))
                : routes.data?.map((route) => (
                    <TableRow
                      key={route.id}
                      className="cursor-pointer"
                      tabIndex={0}
                      onClick={() => router.push(ROUTES.route(route.id))}
                      onKeyDown={(event) => {
                        if (event.key === "Enter") router.push(ROUTES.route(route.id));
                      }}
                    >
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <span className="rounded-md bg-accent px-1.5 py-0.5 font-mono text-xs font-semibold text-primary-strong">
                            {route.code}
                          </span>
                          <div className="min-w-0">
                            <p className="font-medium">{route.name}</p>
                            <p className="text-xs text-muted-foreground">{VEHICLE_TYPE_LABELS[route.vehicleType]}</p>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>{route.origin}</TableCell>
                      <TableCell>{route.destination}</TableCell>
                      <TableCell className="text-right tabular-nums">{formatDistance(route.distanceMeters)}</TableCell>
                      <TableCell className="text-right tabular-nums">{route.stopCount}</TableCell>
                      <TableCell className="text-right tabular-nums">{route.vehicleCount}</TableCell>
                      <TableCell>
                        <StatusBadge
                          label={route.status === "active" ? "Active" : "Inactive"}
                          tone={route.status === "active" ? "success" : "muted"}
                        />
                      </TableCell>
                    </TableRow>
                  ))}
            </TableBody>
          </Table>
        )}
      </Card>
      <RouteFormDialog open={creating} onOpenChange={setCreating} />
    </>
  );
}
