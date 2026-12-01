"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { Controller, useForm } from "react-hook-form";

import { fieldAria, FormField } from "@/components/shared/form-field";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

import { useSubscriptionMutation } from "../hooks/use-subscriptions";
import { planFormSchema, type Plan, type PlanFormValues } from "../schemas/subscription-schemas";
import { subscriptionsService, type PlanInput } from "../services/subscriptions-service";

type Props = { open: boolean; onOpenChange: (open: boolean) => void; plan?: Plan };

export function PlanFormDialog({ open, onOpenChange, plan }: Props) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">{open ? <PlanForm plan={plan} onDone={() => onOpenChange(false)} /> : null}</DialogContent>
    </Dialog>
  );
}

const toInput = (values: PlanFormValues): PlanInput => ({
  name: values.name,
  priceCentavos: Math.round(Number(values.pricePesos) * 100),
  periodMonths: Number(values.periodMonths),
  vehicleLimit: Number(values.vehicleLimit),
  features: values.features
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean),
  highlighted: values.highlighted,
});

function PlanForm({ plan, onDone }: { plan?: Plan; onDone: () => void }) {
  const form = useForm<PlanFormValues>({
    resolver: zodResolver(planFormSchema),
    defaultValues: {
      name: plan?.name ?? "",
      pricePesos: plan ? String(plan.priceCentavos / 100) : "",
      periodMonths: String(plan?.periodMonths ?? 1),
      vehicleLimit: String(plan?.vehicleLimit ?? 1),
      features: plan?.features.join("\n") ?? "",
      highlighted: plan?.highlighted ?? false,
    },
  });
  const save = useSubscriptionMutation(
    (values: PlanFormValues) => (plan ? subscriptionsService.updatePlan(plan.id, toInput(values)) : subscriptionsService.createPlan(toInput(values))),
    plan ? "Plan updated" : "Plan created",
  );
  const archive = useSubscriptionMutation(
    () => subscriptionsService.updatePlan(plan!.id, { status: plan!.status === "active" ? "archived" : "active" }),
    plan?.status === "active" ? "Plan archived" : "Plan restored",
  );
  const errors = form.formState.errors;

  return (
    <form onSubmit={form.handleSubmit((values) => save.mutate(values, { onSuccess: onDone }))} noValidate className="grid gap-4">
      <DialogHeader>
        <DialogTitle>{plan ? `Edit ${plan.name}` : "Create plan"}</DialogTitle>
        <DialogDescription>Plans are recorded by the administrator. Payments are collected outside the app.</DialogDescription>
      </DialogHeader>
      <FormField id="plan-name" label="Plan name" error={errors.name?.message}>
        <Input {...fieldAria("plan-name", errors.name?.message)} placeholder="Standard" {...form.register("name")} />
      </FormField>
      <div className="grid gap-4 sm:grid-cols-3">
        <FormField id="plan-price" label="Price (₱)" error={errors.pricePesos?.message}>
          <Input {...fieldAria("plan-price", errors.pricePesos?.message)} inputMode="decimal" placeholder="599" {...form.register("pricePesos")} />
        </FormField>
        <FormField id="plan-period" label="Billing (months)" error={errors.periodMonths?.message}>
          <Input {...fieldAria("plan-period", errors.periodMonths?.message)} inputMode="numeric" {...form.register("periodMonths")} />
        </FormField>
        <FormField id="plan-vehicles" label="Vehicle limit" error={errors.vehicleLimit?.message}>
          <Input {...fieldAria("plan-vehicles", errors.vehicleLimit?.message)} inputMode="numeric" {...form.register("vehicleLimit")} />
        </FormField>
      </div>
      <FormField id="plan-features" label="Features" hint="One per line, e.g. Real-time tracking." error={errors.features?.message}>
        <Textarea {...fieldAria("plan-features", errors.features?.message)} rows={5} {...form.register("features")} />
      </FormField>
      <Controller
        control={form.control}
        name="highlighted"
        render={({ field }) => (
          <div className="flex items-center gap-2">
            <Checkbox id="plan-highlighted" checked={field.value} onCheckedChange={(checked) => field.onChange(checked === true)} />
            <Label htmlFor="plan-highlighted">Mark as &quot;Most Popular&quot;</Label>
          </div>
        )}
      />
      <DialogFooter className="sm:justify-between">
        {plan ? (
          <Button
            type="button"
            variant={plan.status === "active" ? "destructive-outline" : "outline"}
            disabled={archive.isPending}
            onClick={() => archive.mutate(undefined, { onSuccess: onDone })}
          >
            {plan.status === "active" ? "Archive plan" : "Restore plan"}
          </Button>
        ) : (
          <span />
        )}
        <div className="flex gap-2">
          <Button type="button" variant="outline" onClick={onDone}>
            Cancel
          </Button>
          <Button type="submit" disabled={save.isPending}>
            {save.isPending ? <Loader2 className="animate-spin" aria-hidden /> : null}
            {plan ? "Save plan" : "Create plan"}
          </Button>
        </div>
      </DialogFooter>
    </form>
  );
}
