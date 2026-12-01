"use client";

import { ArrowDown, ArrowLeft, ArrowUp, Loader2, Pencil, Power, RotateCcw, Save, Trash2, Undo2 } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { cn } from "cn";

import { PageHeader } from "@/components/layout/page-header";
import { MapCanvas, type MapLine, type MapPoint } from "@/components/map/map-canvas";
import { useMapColors } from "@/components/map/use-map-colors";
import { ErrorState } from "@/components/shared/error-state";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { ROUTES } from "@/config/routes";
import { formatDistance } from "@/lib/format";
import { VEHICLE_TYPE_LABELS } from "@/lib/transit/transit-labels";
import type { LatLng } from "@/lib/transit/transit-schemas";

import { useRouteDetail, useRouteMutation } from "../hooks/use-routes";
import type { RouteDetail, StopDraft } from "../schemas/route-schemas";
import { routesService } from "../services/routes-service";
import { RouteFormDialog } from "./route-form-dialog";

type Mode = "stops" | "path";

let draftCounter = 0;
const draftKey = () => `draft-${(draftCounter += 1)}`;

const toDrafts = (route: RouteDetail): StopDraft[] =>
  route.stops.map((stop) => ({ key: stop.id, name: stop.name, lat: stop.lat, lng: stop.lng }));

export function RouteEditorView({ id }: { id: string }) {
  const route = useRouteDetail(id);

  if (route.error && !route.data) {
    return <ErrorState title="Couldn't load this route" error={route.error} onRetry={() => void route.refetch()} />;
  }
  if (!route.data) {
    return (
      <div className="grid gap-4">
        <Skeleton className="h-10 w-72" />
        <Skeleton className="h-[32rem] w-full rounded-2xl" />
      </div>
    );
  }
  return <RouteEditor key={route.data.updatedAt} route={route.data} />;
}

function RouteEditor({ route }: { route: RouteDetail }) {
  const colors = useMapColors();
  const [mode, setMode] = useState<Mode>("stops");
  const [editing, setEditing] = useState(false);
  const [stops, setStops] = useState<StopDraft[]>(() => toDrafts(route));
  const [path, setPath] = useState<LatLng[]>(route.path);
  const [stopsDirty, setStopsDirty] = useState(false);
  const [pathDirty, setPathDirty] = useState(false);

  const saveStops = useRouteMutation(
    (drafts: StopDraft[]) => routesService.setStops(route.id, drafts.map(({ name, lat, lng }) => ({ name: name.trim(), lat, lng }))),
    "Stops saved",
  );
  const savePath = useRouteMutation((points: LatLng[]) => routesService.setPath(route.id, points), "Route path saved");
  const toggleStatus = useRouteMutation(
    () => routesService.update(route.id, { status: route.status === "active" ? "inactive" : "active" }),
    route.status === "active" ? "Route deactivated" : "Route activated",
  );

  const updateStops = (next: StopDraft[]) => {
    setStops(next);
    setStopsDirty(true);
  };
  const updatePath = (next: LatLng[]) => {
    setPath(next);
    setPathDirty(true);
  };

  const onMapClick = (position: LatLng) => {
    if (mode === "stops") updateStops([...stops, { key: draftKey(), name: `Stop ${stops.length + 1}`, ...position }]);
    else updatePath([...path, position]);
  };

  const move = (index: number, offset: -1 | 1) => {
    const next = [...stops];
    const [item] = next.splice(index, 1);
    next.splice(index + offset, 0, item);
    updateStops(next);
  };

  const lines = useMemo<MapLine[]>(() => [{ id: "path", path, color: colors.primary, width: 5 }], [path, colors.primary]);
  const points = useMemo<MapPoint[]>(
    () => [
      ...stops.map((stop, index) => ({
        id: stop.key,
        position: stop,
        color: colors.info,
        kind: "stop" as const,
        label: `${index + 1}. ${stop.name}`,
      })),
      ...(mode === "path"
        ? path.map((point, index) => ({ id: `vertex-${index}`, position: point, color: colors["primary-strong"], kind: "vertex" as const }))
        : []),
    ],
    [stops, path, mode, colors],
  );

  const stopsInvalid = stops.length < 2 || stops.some((stop) => stop.name.trim().length < 2);

  return (
    <>
      <PageHeader
        leading={
          <Button asChild variant="ghost" size="icon" aria-label="Back to routes">
            <Link href={ROUTES.routes}>
              <ArrowLeft aria-hidden />
            </Link>
          </Button>
        }
        title={
          <span className="flex flex-wrap items-center gap-2">
            <span className="rounded-md bg-accent px-2 py-0.5 font-mono text-lg text-primary-strong">{route.code}</span>
            {route.name}
            <StatusBadge label={route.status === "active" ? "Active" : "Inactive"} tone={route.status === "active" ? "success" : "muted"} />
          </span>
        }
        description={`${VEHICLE_TYPE_LABELS[route.vehicleType]} · ${route.origin} → ${route.destination}${route.direction ? ` · ${route.direction}` : ""} · ${formatDistance(route.distanceMeters)} · ${route.vehicleCount} vehicle${route.vehicleCount === 1 ? "" : "s"}`}
        actions={
          <>
            <Button variant="outline" onClick={() => setEditing(true)}>
              <Pencil aria-hidden />
              Edit details
            </Button>
            <Button
              variant={route.status === "active" ? "destructive-outline" : "default"}
              onClick={() => toggleStatus.mutate(undefined)}
              disabled={toggleStatus.isPending}
            >
              {toggleStatus.isPending ? <Loader2 className="animate-spin" aria-hidden /> : <Power aria-hidden />}
              {route.status === "active" ? "Deactivate" : "Activate"}
            </Button>
          </>
        }
      />

      <div className="grid gap-4 xl:grid-cols-[22rem_1fr]">
        <Card className="gap-4 p-4">
          <div role="tablist" aria-label="Editing mode" className="grid grid-cols-2 gap-1 rounded-xl bg-muted p-1">
            {(["stops", "path"] as const).map((value) => (
              <button
                key={value}
                role="tab"
                type="button"
                aria-selected={mode === value}
                onClick={() => setMode(value)}
                className={cn(
                  "rounded-lg px-3 py-1.5 text-sm font-medium outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                  mode === value ? "border border-primary bg-accent text-foreground" : "text-muted-foreground hover:text-foreground",
                )}
              >
                {value === "stops" ? `Stops (${stops.length})` : `Path (${path.length} points)`}
              </button>
            ))}
          </div>

          {mode === "stops" ? (
            <>
              <p className="text-xs text-muted-foreground">
                Click the map to add a stop at the end. Order the stops in the direction of travel, first stop = origin.
              </p>
              <ol className="grid max-h-[26rem] gap-2 overflow-y-auto pr-1">
                {stops.map((stop, index) => (
                  <li key={stop.key} className="flex items-center gap-2">
                    <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-info/10 text-xs font-semibold text-info-strong">
                      {index + 1}
                    </span>
                    <Input
                      value={stop.name}
                      aria-label={`Stop ${index + 1} name`}
                      onChange={(event) =>
                        updateStops(stops.map((item) => (item.key === stop.key ? { ...item, name: event.target.value } : item)))
                      }
                      className="h-8"
                    />
                    <Button size="icon-sm" variant="ghost" aria-label="Move up" disabled={index === 0} onClick={() => move(index, -1)}>
                      <ArrowUp aria-hidden />
                    </Button>
                    <Button
                      size="icon-sm"
                      variant="ghost"
                      aria-label="Move down"
                      disabled={index === stops.length - 1}
                      onClick={() => move(index, 1)}
                    >
                      <ArrowDown aria-hidden />
                    </Button>
                    <Button
                      size="icon-sm"
                      variant="ghost"
                      aria-label={`Remove ${stop.name}`}
                      onClick={() => updateStops(stops.filter((item) => item.key !== stop.key))}
                    >
                      <Trash2 aria-hidden />
                    </Button>
                  </li>
                ))}
              </ol>
              {stopsInvalid ? <p className="text-xs text-destructive-strong">A route needs at least 2 named stops.</p> : null}
              <div className="flex flex-wrap gap-2">
                <Button disabled={!stopsDirty || stopsInvalid || saveStops.isPending} onClick={() => saveStops.mutate(stops)}>
                  {saveStops.isPending ? <Loader2 className="animate-spin" aria-hidden /> : <Save aria-hidden />}
                  Save stops
                </Button>
                <Button
                  variant="outline"
                  disabled={!stopsDirty}
                  onClick={() => {
                    setStops(toDrafts(route));
                    setStopsDirty(false);
                  }}
                >
                  <RotateCcw aria-hidden />
                  Discard
                </Button>
              </div>
              {route.path.length === 0 ? (
                <p className="text-xs text-muted-foreground">No path yet: saving stops draws a straight path through them until you draw the road path.</p>
              ) : null}
            </>
          ) : (
            <>
              <p className="text-xs text-muted-foreground">
                Click along the road to trace the path in the direction of travel. GPS matching, ETAs and off-route alerts use this line.
              </p>
              <div className="flex flex-wrap gap-2">
                <Button variant="outline" size="sm" disabled={path.length === 0} onClick={() => updatePath(path.slice(0, -1))}>
                  <Undo2 aria-hidden />
                  Undo point
                </Button>
                <Button variant="outline" size="sm" disabled={path.length === 0} onClick={() => updatePath([])}>
                  <Trash2 aria-hidden />
                  Clear
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={stops.length < 2}
                  onClick={() => updatePath(stops.map(({ lat, lng }) => ({ lat, lng })))}
                >
                  Use stops as path
                </Button>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button disabled={!pathDirty || path.length < 2 || savePath.isPending} onClick={() => savePath.mutate(path)}>
                  {savePath.isPending ? <Loader2 className="animate-spin" aria-hidden /> : <Save aria-hidden />}
                  Save path
                </Button>
                <Button
                  variant="outline"
                  disabled={!pathDirty}
                  onClick={() => {
                    setPath(route.path);
                    setPathDirty(false);
                  }}
                >
                  <RotateCcw aria-hidden />
                  Discard
                </Button>
              </div>
            </>
          )}
        </Card>

        <MapCanvas
          className="h-[36rem]"
          lines={lines}
          points={points}
          fitKey={route.id}
          cursor="crosshair"
          onMapClick={onMapClick}
        />
      </div>
      <RouteFormDialog open={editing} onOpenChange={setEditing} route={route} />
    </>
  );
}
