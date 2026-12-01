"use client";

import { CircleCheck, CircleDashed, ShieldCheck, ShieldAlert } from "lucide-react";
import { cn } from "cn";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";

import { useUpdateChecklistItem } from "../../hooks/use-application-mutations";
import type { ApplicationDetail, ChecklistItem } from "../../schemas/application-schemas";

type Props = { application: ApplicationDetail; canReview: boolean };

const GROUPS = [
  { key: "driver", label: "Driver verification" },
  { key: "vehicle", label: "Vehicle verification" },
] as const;

export function VerificationChecklist({ application, canReview }: Props) {
  const update = useUpdateChecklistItem(application.id);
  const passed = application.checklist.filter((item) => item.passed).length;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Verification checklist</CardTitle>
        <CardDescription>
          {passed} of {application.checklist.length} checks passed. Automatic checks come from the submitted data.
        </CardDescription>
      </CardHeader>
      <CardContent className="grid gap-5">
        {GROUPS.map((group) => (
          <fieldset key={group.key} className="grid gap-1">
            <legend className="mb-1 text-xs font-semibold tracking-wide text-muted-foreground uppercase">{group.label}</legend>
            {application.checklist
              .filter((item) => item.group === group.key)
              .map((item) => (
                <ChecklistRow
                  key={item.key}
                  item={item}
                  disabled={!canReview || update.isPending}
                  pending={update.isPending && update.variables?.key === item.key}
                  onToggle={(checked) => update.mutate({ key: item.key, checked })}
                />
              ))}
          </fieldset>
        ))}
      </CardContent>
    </Card>
  );
}

function ChecklistRow({
  item,
  disabled,
  pending,
  onToggle,
}: {
  item: ChecklistItem;
  disabled: boolean;
  pending: boolean;
  onToggle: (checked: boolean) => void;
}) {
  const id = `check-${item.key}`;

  if (item.source === "auto") {
    const Icon = item.passed ? CircleCheck : CircleDashed;
    return (
      <div className="flex items-start gap-2.5 rounded-lg px-1 py-1.5 text-sm">
        <Icon aria-hidden className={cn("mt-0.5 size-4 shrink-0", item.passed ? "text-success-strong" : "text-destructive-strong")} />
        <span className="flex-1">
          {item.label}
          <span className="sr-only">{item.passed ? " (passed)" : " (not met)"}</span>
        </span>
        <Badge variant="outline" className="text-[10px] text-muted-foreground">
          Auto
        </Badge>
      </div>
    );
  }

  return (
    <label htmlFor={id} className={cn("flex items-start gap-2.5 rounded-lg px-1 py-1.5 text-sm", !disabled && "cursor-pointer hover:bg-muted")}>
      <Checkbox
        id={id}
        checked={item.passed}
        disabled={disabled}
        onCheckedChange={(value) => onToggle(value === true)}
        className={cn("mt-0.5", pending && "animate-pulse")}
      />
      <span className="flex-1">{item.label}</span>
    </label>
  );
}

export function ApprovalReadiness({ application }: { application: ApplicationDetail }) {
  const { canApprove, blockers } = application.readiness;
  if (application.status === "approved" || application.status === "rejected") return null;

  return (
    <div
      className={cn(
        "rounded-2xl border p-4",
        canApprove ? "border-success/40 bg-success/10" : "border-primary/40 bg-accent",
      )}
      aria-live="polite"
    >
      <div className="flex items-center gap-2 font-semibold">
        {canApprove ? (
          <ShieldCheck aria-hidden className="size-5 text-success-strong" />
        ) : (
          <ShieldAlert aria-hidden className="size-5 text-primary-strong" />
        )}
        {canApprove ? "Ready for approval" : `${blockers.length} requirement${blockers.length === 1 ? "" : "s"} before approval`}
      </div>
      {canApprove ? (
        <p className="mt-1 text-sm text-muted-foreground">All mandatory documents are verified and every check has passed.</p>
      ) : (
        <ul className="mt-2 grid list-disc gap-1 pl-5 text-sm">
          {blockers.slice(0, 6).map((blocker) => (
            <li key={blocker}>{blocker}</li>
          ))}
          {blockers.length > 6 ? <li className="text-muted-foreground">and {blockers.length - 6} more</li> : null}
        </ul>
      )}
    </div>
  );
}
