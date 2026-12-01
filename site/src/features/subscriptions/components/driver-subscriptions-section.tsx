"use client";

import { AlertTriangle, MoreHorizontal, Plus, Search, Users } from "lucide-react";
import { useState } from "react";

import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { SimplePager } from "@/components/shared/simple-pager";
import { StatusBadge } from "@/components/shared/status-badge";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { formatDate } from "@/lib/format";

import { useDriverSubscriptions, usePlans, useSubscriptionMutation, useUnassignedDrivers } from "../hooks/use-subscriptions";
import { SUBSCRIPTION_STATE_LABELS, type DriverSubscription, type SubscriptionFilters } from "../schemas/subscription-schemas";
import { subscriptionsService } from "../services/subscriptions-service";
import { AssignSubscriptionDialog } from "./assign-subscription-dialog";

const PLAN_TONES = ["muted", "warning", "info", "success"] as const;

export function DriverSubscriptionsSection() {
  const [search, setSearch] = useState("");
  const [state, setState] = useState<SubscriptionFilters["state"]>("all");
  const [page, setPage] = useState(1);
  const [assigning, setAssigning] = useState<{ driverId?: string } | null>(null);
  const [changing, setChanging] = useState<DriverSubscription | null>(null);
  const [cancelling, setCancelling] = useState<DriverSubscription | null>(null);
  const debounced = useDebouncedValue(search, 300);
  const subscriptions = useDriverSubscriptions({ search: debounced, state, page });
  const unassigned = useUnassignedDrivers();
  const plans = usePlans();
  const renew = useSubscriptionMutation((id: string) => subscriptionsService.renew(id), "Subscription renewed");
  const cancel = useSubscriptionMutation((id: string) => subscriptionsService.cancel(id), "Subscription cancelled");
  const planTone = (planId: string) => PLAN_TONES[Math.max(0, (plans.data ?? []).findIndex((plan) => plan.id === planId)) % PLAN_TONES.length];

  return (
    <div className="grid gap-4">
      {unassigned.data && unassigned.data.length > 0 ? (
        <Card className="gap-3 border-warning/40 bg-warning/10 p-4">
          <div className="flex items-start gap-3">
            <AlertTriangle aria-hidden className="mt-0.5 size-5 text-warning-strong" />
            <div className="grid gap-1">
              <p className="font-semibold">
                {unassigned.data.length} approved driver{unassigned.data.length === 1 ? " has" : "s have"} no active subscription
              </p>
              <p className="text-sm text-muted-foreground">They can&apos;t start trips until a plan is assigned.</p>
            </div>
          </div>
          <ul className="flex flex-wrap gap-2">
            {unassigned.data.slice(0, 8).map((driver) => (
              <li key={driver.id}>
                <Button size="sm" variant="outline" onClick={() => setAssigning({ driverId: driver.id })}>
                  <Plus aria-hidden />
                  {driver.fullName}
                  {driver.vehicle ? ` · ${driver.vehicle.plateNumber}` : ""}
                </Button>
              </li>
            ))}
          </ul>
        </Card>
      ) : null}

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
              placeholder="Search driver, plate number, or plan..."
              aria-label="Search subscriptions"
              className="pl-9"
            />
          </div>
          <Select
            value={state}
            onValueChange={(value) => {
              setState(value as SubscriptionFilters["state"]);
              setPage(1);
            }}
          >
            <SelectTrigger aria-label="Status" className="md:w-44">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All statuses</SelectItem>
              <SelectItem value="active">Active</SelectItem>
              <SelectItem value="expiring_soon">Expiring Soon</SelectItem>
              <SelectItem value="expired">Expired</SelectItem>
              <SelectItem value="cancelled">Cancelled</SelectItem>
            </SelectContent>
          </Select>
          <Button className="md:ml-auto" onClick={() => setAssigning({})}>
            <Plus aria-hidden />
            Assign Subscription
          </Button>
        </div>

        {subscriptions.error && !subscriptions.data ? (
          <ErrorState title="Couldn't load subscriptions" error={subscriptions.error} onRetry={() => void subscriptions.refetch()} />
        ) : subscriptions.data?.items.length === 0 ? (
          <EmptyState icon={Users} title="No subscriptions found" description="Assign a plan to an approved driver to get started." />
        ) : (
          <>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Driver</TableHead>
                  <TableHead>Plan</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Billing Period</TableHead>
                  <TableHead className="w-12">
                    <span className="sr-only">Actions</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {subscriptions.isLoading
                  ? Array.from({ length: 4 }, (_, index) => (
                      <TableRow key={index}>
                        <TableCell colSpan={5}>
                          <Skeleton className="h-6 w-full" />
                        </TableCell>
                      </TableRow>
                    ))
                  : subscriptions.data?.items.map((subscription) => (
                      <TableRow key={subscription.id}>
                        <TableCell>
                          <p className="font-medium">{subscription.driver.fullName}</p>
                          <p className="text-xs text-muted-foreground">{subscription.driver.vehicle?.plateNumber ?? "No vehicle"}</p>
                        </TableCell>
                        <TableCell>
                          <StatusBadge label={subscription.plan.name} tone={planTone(subscription.plan.id)} />
                        </TableCell>
                        <TableCell>
                          <StatusBadge {...SUBSCRIPTION_STATE_LABELS[subscription.state]} />
                          {subscription.state === "expiring_soon" ? (
                            <span className="ml-2 text-xs text-muted-foreground">{subscription.daysLeft} days left</span>
                          ) : null}
                        </TableCell>
                        <TableCell className="whitespace-nowrap">
                          {formatDate(subscription.startsAt)} – {formatDate(subscription.endsAt)}
                        </TableCell>
                        <TableCell>
                          {subscription.status === "active" ? (
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="icon-sm" aria-label={`Actions for ${subscription.driver.fullName}`}>
                                  <MoreHorizontal aria-hidden />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                <DropdownMenuItem onSelect={() => renew.mutate(subscription.id)}>Renew one period</DropdownMenuItem>
                                <DropdownMenuItem onSelect={() => setChanging(subscription)}>Change plan</DropdownMenuItem>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem variant="destructive" onSelect={() => setCancelling(subscription)}>
                                  Cancel subscription
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          ) : null}
                        </TableCell>
                      </TableRow>
                    ))}
              </TableBody>
            </Table>
            {subscriptions.data ? <SimplePager {...subscriptions.data} noun="subscriptions" onPageChange={setPage} /> : null}
          </>
        )}
      </Card>

      <AssignSubscriptionDialog open={assigning !== null} onOpenChange={(open) => !open && setAssigning(null)} driverId={assigning?.driverId} />
      <ChangePlanDialog subscription={changing} onClose={() => setChanging(null)} />
      <AlertDialog open={cancelling !== null} onOpenChange={(open) => !open && setCancelling(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Cancel this subscription?</AlertDialogTitle>
            <AlertDialogDescription>
              {cancelling?.driver.fullName} won&apos;t be able to start new trips until a new subscription is assigned. A trip in progress is not
              interrupted.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep it</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive-strong text-white hover:bg-destructive-strong/90"
              onClick={() => cancelling && cancel.mutate(cancelling.id)}
            >
              Cancel subscription
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function ChangePlanDialog({ subscription, onClose }: { subscription: DriverSubscription | null; onClose: () => void }) {
  const plans = usePlans();
  const [planId, setPlanId] = useState("");
  const change = useSubscriptionMutation(
    (input: { id: string; planId: string }) => subscriptionsService.changePlan(input.id, input.planId),
    "Plan changed",
  );
  return (
    <Dialog
      open={subscription !== null}
      onOpenChange={(open) => {
        if (!open) {
          setPlanId("");
          onClose();
        }
      }}
    >
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Change plan for {subscription?.driver.fullName}</DialogTitle>
        </DialogHeader>
        <Select value={planId} onValueChange={setPlanId}>
          <SelectTrigger aria-label="New plan" className="w-full">
            <SelectValue placeholder="Select a plan" />
          </SelectTrigger>
          <SelectContent>
            {(plans.data ?? [])
              .filter((plan) => plan.status === "active" && plan.id !== subscription?.plan.id)
              .map((plan) => (
                <SelectItem key={plan.id} value={plan.id}>
                  {plan.name}
                </SelectItem>
              ))}
          </SelectContent>
        </Select>
        <p className="text-xs text-muted-foreground">The billing period stays the same.</p>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button
            disabled={!planId || !subscription || change.isPending}
            onClick={() => subscription && change.mutate({ id: subscription.id, planId }, { onSuccess: onClose })}
          >
            Change plan
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
