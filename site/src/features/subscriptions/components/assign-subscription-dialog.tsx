"use client";

import { Loader2 } from "lucide-react";
import { useState } from "react";

import { FormField } from "@/components/shared/form-field";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ApiError } from "@/lib/api/api-error";
import { formatPeso } from "@/lib/format";

import { usePlans, useSubscriptionMutation, useUnassignedDrivers } from "../hooks/use-subscriptions";
import { subscriptionsService } from "../services/subscriptions-service";

type Props = { open: boolean; onOpenChange: (open: boolean) => void; driverId?: string };

export function AssignSubscriptionDialog({ open, onOpenChange, driverId }: Props) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">{open ? <AssignForm initialDriverId={driverId} onDone={() => onOpenChange(false)} /> : null}</DialogContent>
    </Dialog>
  );
}

function AssignForm({ initialDriverId, onDone }: { initialDriverId?: string; onDone: () => void }) {
  const drivers = useUnassignedDrivers();
  const plans = usePlans();
  const [driverId, setDriverId] = useState(initialDriverId ?? "");
  const [planId, setPlanId] = useState("");
  const [startsOn, setStartsOn] = useState("");
  const assign = useSubscriptionMutation(
    () => subscriptionsService.assign({ driverId, planId, startsOn: startsOn || undefined }),
    "Subscription assigned",
  );
  const activePlans = (plans.data ?? []).filter((plan) => plan.status === "active");
  const serverError = assign.error instanceof ApiError ? assign.error.message : null;

  return (
    <form
      noValidate
      className="grid gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        if (driverId && planId) assign.mutate(undefined, { onSuccess: onDone });
      }}
    >
      <DialogHeader>
        <DialogTitle>Assign subscription</DialogTitle>
        <DialogDescription>Drivers need an active subscription to start trips.</DialogDescription>
      </DialogHeader>
      <FormField id="assign-driver" label="Driver" hint="Approved drivers without an active subscription.">
        <Select value={driverId} onValueChange={setDriverId}>
          <SelectTrigger id="assign-driver" className="w-full">
            <SelectValue placeholder={drivers.isLoading ? "Loading drivers..." : "Select a driver"} />
          </SelectTrigger>
          <SelectContent>
            {(drivers.data ?? []).map((driver) => (
              <SelectItem key={driver.id} value={driver.id}>
                {driver.fullName}
                {driver.vehicle ? ` · ${driver.vehicle.plateNumber}` : ""}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </FormField>
      <FormField id="assign-plan" label="Plan">
        <Select value={planId} onValueChange={setPlanId}>
          <SelectTrigger id="assign-plan" className="w-full">
            <SelectValue placeholder="Select a plan" />
          </SelectTrigger>
          <SelectContent>
            {activePlans.map((plan) => (
              <SelectItem key={plan.id} value={plan.id}>
                {plan.name} · {formatPeso(plan.priceCentavos)} / {plan.periodMonths === 1 ? "month" : `${plan.periodMonths} months`}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </FormField>
      <FormField id="assign-start" label="Start date (optional)" hint="Leave empty to start today.">
        <Input id="assign-start" type="date" value={startsOn} onChange={(event) => setStartsOn(event.target.value)} />
      </FormField>
      {serverError ? (
        <p role="alert" className="text-sm font-medium text-destructive-strong">
          {serverError}
        </p>
      ) : null}
      <DialogFooter>
        <Button type="button" variant="outline" onClick={onDone}>
          Cancel
        </Button>
        <Button type="submit" disabled={!driverId || !planId || assign.isPending}>
          {assign.isPending ? <Loader2 className="animate-spin" aria-hidden /> : null}
          Assign
        </Button>
      </DialogFooter>
    </form>
  );
}
