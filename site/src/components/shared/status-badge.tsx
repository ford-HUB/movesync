import { cn } from "cn";

export type StatusTone = "warning" | "info" | "success" | "destructive" | "muted";

const TONE_CLASSES: Record<StatusTone, { badge: string; dot: string }> = {
  warning: { badge: "bg-warning/15 text-warning-strong", dot: "bg-warning" },
  info: { badge: "bg-info/10 text-info-strong", dot: "bg-info" },
  success: { badge: "bg-success/12 text-success-strong", dot: "bg-success" },
  destructive: { badge: "bg-destructive/10 text-destructive-strong", dot: "bg-destructive" },
  muted: { badge: "bg-muted text-muted-foreground ring-1 ring-border", dot: "bg-muted-foreground" },
};

export function StatusBadge({ label, tone, className }: { label: string; tone: StatusTone; className?: string }) {
  const classes = TONE_CLASSES[tone];
  return (
    <span
      className={cn(
        "inline-flex h-6 shrink-0 items-center gap-1.5 rounded-full px-2.5 text-xs font-semibold whitespace-nowrap",
        classes.badge,
        className,
      )}
    >
      <span aria-hidden className={cn("size-1.5 rounded-full", classes.dot)} />
      {label}
    </span>
  );
}
