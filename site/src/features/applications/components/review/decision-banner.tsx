import { CircleCheck, CircleX, FilePen } from "lucide-react";
import { cn } from "cn";

import { formatDateTime } from "@/lib/format";

import type { ApplicationDetail } from "../../schemas/application-schemas";

export function DecisionBanner({ application }: { application: ApplicationDetail }) {
  const { status, decision, openCorrections } = application;

  if (status === "correction_requested") {
    return (
      <section className="mb-6 rounded-2xl border border-warning/40 bg-warning/10 p-4" aria-labelledby="corrections-title">
        <div className="flex items-start gap-3">
          <FilePen aria-hidden className="mt-0.5 size-5 shrink-0 text-warning-strong" />
          <div className="min-w-0 flex-1">
            <h2 id="corrections-title" className="font-semibold">
              Waiting for the driver to submit corrections
            </h2>
            <p className="text-sm text-muted-foreground">
              Review actions reopen when the driver resubmits. You can still reject the application.
            </p>
            {openCorrections.length > 0 ? (
              <ul className="mt-3 grid gap-2">
                {openCorrections.map((item) => (
                  <li key={item.id} className="rounded-xl bg-background/70 px-3 py-2 text-sm">
                    <span className="font-semibold">{item.targetLabel}:</span> {item.reason}
                    <span className="block text-xs text-muted-foreground">
                      Requested by {item.requestedByName} · {formatDateTime(item.requestedAt)}
                    </span>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        </div>
      </section>
    );
  }

  if (!decision || (status !== "approved" && status !== "rejected")) return null;
  const approved = status === "approved";
  const Icon = approved ? CircleCheck : CircleX;

  return (
    <section
      className={cn(
        "mb-6 flex items-start gap-3 rounded-2xl border p-4",
        approved ? "border-success/40 bg-success/10" : "border-destructive/40 bg-destructive/10",
      )}
    >
      <Icon aria-hidden className={cn("mt-0.5 size-5 shrink-0", approved ? "text-success-strong" : "text-destructive-strong")} />
      <div className="min-w-0 text-sm">
        <h2 className="text-base font-semibold">{approved ? "Application approved" : "Application rejected"}</h2>
        <p className="text-muted-foreground">
          {approved ? "Approved" : "Rejected"} by {decision.decidedByName ?? "an administrator"} on {formatDateTime(decision.decidedAt)}
        </p>
        {decision.reason ? <p className="mt-2 whitespace-pre-line">{decision.reason}</p> : null}
      </div>
    </section>
  );
}
