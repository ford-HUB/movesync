"use client";

import { Loader2, Save } from "lucide-react";
import { useState } from "react";

import { ErrorState } from "@/components/shared/error-state";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { formatPeso } from "@/lib/format";
import { VEHICLE_TYPE_LABELS } from "@/lib/transit/transit-labels";

import { useUpdateTypeSetting, useVehicleTypeSettings } from "../hooks/use-vehicles";
import type { VehicleTypeSetting } from "../schemas/vehicle-schemas";

const DISCOUNT = 0.2;
const pesos = (centavos: number) => String(centavos / 100);
const toCentavos = (value: string) => Math.round(Number(value) * 100);
const DECIMAL = /^\d+(\.\d{1,2})?$/;

export function VehicleTypeSettings() {
  const settings = useVehicleTypeSettings();
  return (
    <Card className="gap-4 p-5">
      <div>
        <h2 className="text-base font-semibold">Vehicle types and fares</h2>
        <p className="text-sm text-muted-foreground">
          Maximum passenger capacity (used when verifying a vehicle) and the fare matrix riders see as &quot;Estimated fare&quot;. Students, seniors
          and PWD get 20% off. Check the figures against the official LTFRB fare matrix.
        </p>
      </div>
      {settings.error && !settings.data ? (
        <ErrorState title="Couldn't load vehicle types" error={settings.error} onRetry={() => void settings.refetch()} />
      ) : !settings.data ? (
        <Skeleton className="h-40 w-full" />
      ) : (
        <ul className="grid gap-3 lg:grid-cols-2">
          {settings.data.map((setting) => (
            <TypeRow key={setting.vehicleType} setting={setting} />
          ))}
        </ul>
      )}
    </Card>
  );
}

function Field({ id, label, value, onChange, invalid }: { id: string; label: string; value: string; onChange: (value: string) => void; invalid: boolean }) {
  return (
    <div className="grid gap-1.5">
      <label htmlFor={id} className="text-xs font-medium text-muted-foreground">
        {label}
      </label>
      <Input id={id} inputMode="decimal" value={value} aria-invalid={invalid || undefined} onChange={(event) => onChange(event.target.value.replace(/[^\d.]/g, ""))} />
    </div>
  );
}

function TypeRow({ setting }: { setting: VehicleTypeSetting }) {
  const [capacity, setCapacity] = useState(String(setting.maxCapacity));
  const [base, setBase] = useState(pesos(setting.baseFareCentavos));
  const [baseKm, setBaseKm] = useState(String(setting.baseKm));
  const [perKm, setPerKm] = useState(pesos(setting.perKmCentavos));
  const update = useUpdateTypeSetting();
  const id = setting.vehicleType;

  const capacityNumber = Number(capacity);
  const invalid = {
    capacity: !Number.isInteger(capacityNumber) || capacityNumber < 1 || capacityNumber > 200,
    base: !DECIMAL.test(base),
    baseKm: !DECIMAL.test(baseKm) || Number(baseKm) > 100,
    perKm: !DECIMAL.test(perKm),
  };
  const anyInvalid = Object.values(invalid).some(Boolean);
  const next = {
    maxCapacity: capacityNumber,
    baseFareCentavos: toCentavos(base),
    baseKm: Number(baseKm),
    perKmCentavos: toCentavos(perKm),
  };
  const changed =
    next.maxCapacity !== setting.maxCapacity ||
    next.baseFareCentavos !== setting.baseFareCentavos ||
    next.baseKm !== setting.baseKm ||
    next.perKmCentavos !== setting.perKmCentavos;

  return (
    <li className="grid gap-3 rounded-xl border p-4">
      <div className="flex items-center justify-between gap-2">
        <p className="font-semibold">{VEHICLE_TYPE_LABELS[setting.vehicleType]}</p>
        <Button
          variant="outline"
          size="sm"
          disabled={anyInvalid || !changed || update.isPending}
          onClick={() => update.mutate({ type: setting.vehicleType, ...next })}
        >
          {update.isPending ? <Loader2 className="animate-spin" aria-hidden /> : <Save aria-hidden />}
          Save
        </Button>
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Field id={`${id}-capacity`} label="Max seats" value={capacity} onChange={setCapacity} invalid={invalid.capacity} />
        <Field id={`${id}-base`} label="Base fare (₱)" value={base} onChange={setBase} invalid={invalid.base} />
        <Field id={`${id}-base-km`} label="Covers first (km)" value={baseKm} onChange={setBaseKm} invalid={invalid.baseKm} />
        <Field id={`${id}-per-km`} label="Per extra km (₱)" value={perKm} onChange={setPerKm} invalid={invalid.perKm} />
      </div>
      {!anyInvalid ? (
        <p className="text-xs text-muted-foreground">
          Example 10 km: {formatPeso(next.baseFareCentavos + Math.max(0, Math.ceil(10 - next.baseKm)) * next.perKmCentavos)} · discounted{" "}
          {formatPeso(Math.round((next.baseFareCentavos + Math.max(0, Math.ceil(10 - next.baseKm)) * next.perKmCentavos) * (1 - DISCOUNT)))}
        </p>
      ) : null}
    </li>
  );
}
