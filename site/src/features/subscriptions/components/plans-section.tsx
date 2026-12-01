"use client";

import { Check, CreditCard, Pencil, Plus } from "lucide-react";
import { useState } from "react";
import { cn } from "cn";

import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { StatusBadge } from "@/components/shared/status-badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { formatPeso } from "@/lib/format";

import { usePlans } from "../hooks/use-subscriptions";
import type { Plan } from "../schemas/subscription-schemas";
import { PlanFormDialog } from "./plan-form-dialog";

export function PlansSection() {
  const plans = usePlans();
  const [editing, setEditing] = useState<Plan | null>(null);
  const [creating, setCreating] = useState(false);

  return (
    <div className="grid gap-4">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">Create and manage subscription plans for drivers.</p>
        <Button onClick={() => setCreating(true)}>
          <Plus aria-hidden />
          Create Plan
        </Button>
      </div>
      {plans.error && !plans.data ? (
        <ErrorState title="Couldn't load plans" error={plans.error} onRetry={() => void plans.refetch()} />
      ) : !plans.data ? (
        <div className="grid gap-4 md:grid-cols-3">
          {[0, 1, 2].map((key) => (
            <Skeleton key={key} className="h-80 rounded-2xl" />
          ))}
        </div>
      ) : plans.data.length === 0 ? (
        <EmptyState icon={CreditCard} title="No plans yet" description="Create the plans drivers can subscribe to, e.g. Starter, Standard and Premium." />
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {plans.data.map((plan) => (
            <Card
              key={plan.id}
              className={cn(
                "relative gap-4 p-6",
                plan.highlighted && plan.status === "active" && "border-2 border-primary bg-accent/60",
                plan.status === "archived" && "opacity-70",
              )}
            >
              {plan.highlighted && plan.status === "active" ? (
                <span className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-primary px-3 py-0.5 text-xs font-semibold text-primary-foreground">
                  Most Popular
                </span>
              ) : null}
              <div className="flex items-start justify-between gap-2">
                <h3 className="text-lg font-bold">{plan.name}</h3>
                {plan.status === "archived" ? <StatusBadge label="Archived" tone="muted" /> : null}
              </div>
              <p>
                <span className="text-3xl font-bold">{formatPeso(plan.priceCentavos)}</span>
                <span className="text-sm text-muted-foreground"> / {plan.periodMonths === 1 ? "month" : `${plan.periodMonths} months`}</span>
              </p>
              <ul className="grid gap-2 text-sm">
                <li className="flex items-center gap-2">
                  <Check aria-hidden className="size-4 text-success-strong" />
                  Up to {plan.vehicleLimit} vehicle{plan.vehicleLimit === 1 ? "" : "s"}
                </li>
                {plan.features.map((feature) => (
                  <li key={feature} className="flex items-center gap-2">
                    <Check aria-hidden className="size-4 text-success-strong" />
                    {feature}
                  </li>
                ))}
              </ul>
              <p className="mt-auto text-xs text-muted-foreground">
                {plan.activeSubscribers} active subscriber{plan.activeSubscribers === 1 ? "" : "s"}
              </p>
              <Button variant="outline" onClick={() => setEditing(plan)}>
                <Pencil aria-hidden />
                Edit
              </Button>
            </Card>
          ))}
        </div>
      )}
      <PlanFormDialog open={creating} onOpenChange={setCreating} />
      <PlanFormDialog open={editing !== null} onOpenChange={(open) => !open && setEditing(null)} plan={editing ?? undefined} />
    </div>
  );
}
