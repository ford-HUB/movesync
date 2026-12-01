import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "cn";

export type KeyValueItem = { label: string; value: ReactNode; icon?: LucideIcon; emphasis?: "default" | "danger" };

export function KeyValueList({ items, className }: { items: KeyValueItem[]; className?: string }) {
  return (
    <dl className={cn("divide-y", className)}>
      {items.map(({ label, value, icon: Icon, emphasis }) => (
        <div key={label} className="flex items-start justify-between gap-4 py-2.5 text-sm">
          <dt className="flex shrink-0 items-center gap-2 text-muted-foreground">
            {Icon ? <Icon aria-hidden className="size-4" /> : null}
            {label}
          </dt>
          <dd className={cn("text-right font-semibold break-words", emphasis === "danger" && "text-destructive-strong")}>
            {value ?? "—"}
          </dd>
        </div>
      ))}
    </dl>
  );
}
