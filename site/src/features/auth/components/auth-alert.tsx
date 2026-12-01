import { CircleAlert, CircleCheck, Info } from "lucide-react";
import { cn } from "cn";

const TONES = {
  error: { icon: CircleAlert, className: "border-destructive/30 bg-destructive/10 text-destructive-strong" },
  success: { icon: CircleCheck, className: "border-success/30 bg-success/10 text-success-strong" },
  info: { icon: Info, className: "border-primary/40 bg-accent text-accent-foreground" },
} as const;

export function AuthAlert({ tone, children }: { tone: keyof typeof TONES; children: React.ReactNode }) {
  const { icon: Icon, className } = TONES[tone];
  return (
    <div role={tone === "error" ? "alert" : "status"} className={cn("mb-4 flex gap-2.5 rounded-xl border px-3.5 py-3 text-sm", className)}>
      <Icon aria-hidden className={cn("mt-0.5 size-4 shrink-0", tone === "info" && "text-primary-strong")} />
      <div>{children}</div>
    </div>
  );
}
