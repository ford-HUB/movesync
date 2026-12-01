"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";

import { fieldAria, FormField } from "@/components/shared/form-field";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ROUTES } from "@/config/routes";
import { applyServerErrors } from "@/lib/api/api-error";
import { VEHICLE_TYPE_LABELS } from "@/lib/transit/transit-labels";
import { VEHICLE_TYPES } from "@/lib/transit/transit-schemas";

import { useRouteMutation } from "../hooks/use-routes";
import { routeFormSchema, type RouteDetail, type RouteFormValues } from "../schemas/route-schemas";
import { routesService } from "../services/routes-service";

const FIELDS = ["code", "name", "vehicleType", "origin", "destination", "direction"] as const;

type Props = { open: boolean; onOpenChange: (open: boolean) => void; route?: RouteDetail };

export function RouteFormDialog({ open, onOpenChange, route }: Props) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">{open ? <RouteForm route={route} onDone={() => onOpenChange(false)} /> : null}</DialogContent>
    </Dialog>
  );
}

function RouteForm({ route, onDone }: { route?: RouteDetail; onDone: () => void }) {
  const router = useRouter();
  const form = useForm<RouteFormValues>({
    resolver: zodResolver(routeFormSchema),
    defaultValues: {
      code: route?.code ?? "",
      name: route?.name ?? "",
      vehicleType: route?.vehicleType ?? "jeepney",
      origin: route?.origin ?? "",
      destination: route?.destination ?? "",
      direction: route?.direction ?? "",
    },
  });
  const save = useRouteMutation(
    (values: RouteFormValues) => (route ? routesService.update(route.id, values) : routesService.create(values)),
    route ? "Route updated" : "Route created",
  );
  const errors = form.formState.errors;

  const submit = form.handleSubmit((values) =>
    save.mutate(values, {
      onSuccess: (saved) => {
        onDone();
        if (!route) router.push(ROUTES.route(saved.id));
      },
      onError: (error) => {
        if (!applyServerErrors(error, form.setError, FIELDS) && error instanceof Error) toast.error(error.message);
      },
    }),
  );

  return (
    <form onSubmit={submit} noValidate className="grid gap-4">
      <DialogHeader>
        <DialogTitle>{route ? "Edit route" : "Create route"}</DialogTitle>
        <DialogDescription>
          {route ? "Update the route details. Stops and the path are edited on the map." : "Add the route details, then place its stops and path on the map."}
        </DialogDescription>
      </DialogHeader>
      <div className="grid gap-4 sm:grid-cols-[8rem_1fr]">
        <FormField id="route-code" label="Code" error={errors.code?.message}>
          <Input {...fieldAria("route-code", errors.code?.message)} placeholder="04B" {...form.register("code")} />
        </FormField>
        <FormField id="route-name" label="Route name" error={errors.name?.message}>
          <Input {...fieldAria("route-name", errors.name?.message)} placeholder="Opao – Mandaue" {...form.register("name")} />
        </FormField>
      </div>
      <FormField id="route-type" label="Vehicle type" error={errors.vehicleType?.message}>
        <Controller
          control={form.control}
          name="vehicleType"
          render={({ field }) => (
            <Select value={field.value} onValueChange={field.onChange}>
              <SelectTrigger id="route-type" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {VEHICLE_TYPES.map((type) => (
                  <SelectItem key={type} value={type}>
                    {VEHICLE_TYPE_LABELS[type]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        />
      </FormField>
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField id="route-origin" label="Origin" error={errors.origin?.message}>
          <Input {...fieldAria("route-origin", errors.origin?.message)} placeholder="Opao Terminal" {...form.register("origin")} />
        </FormField>
        <FormField id="route-destination" label="Destination" error={errors.destination?.message}>
          <Input
            {...fieldAria("route-destination", errors.destination?.message)}
            placeholder="Mandaue Terminal"
            {...form.register("destination")}
          />
        </FormField>
      </div>
      <FormField id="route-direction" label="Direction (optional)" error={errors.direction?.message} hint='Shown to riders, e.g. "Mandaue (North)".'>
        <Input {...fieldAria("route-direction", errors.direction?.message)} {...form.register("direction")} />
      </FormField>
      <DialogFooter>
        <Button type="button" variant="outline" onClick={onDone}>
          Cancel
        </Button>
        <Button type="submit" disabled={save.isPending}>
          {save.isPending ? <Loader2 className="animate-spin" aria-hidden /> : null}
          {route ? "Save changes" : "Create route"}
        </Button>
      </DialogFooter>
    </form>
  );
}
