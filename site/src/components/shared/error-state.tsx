import { CircleAlert, RotateCw } from "lucide-react";
import { cn } from "cn";

import { Button } from "@/components/ui/button";
import { errorMessage } from "@/lib/api/api-error";

type ErrorStateProps = {
  title?: string;
  error: unknown;
  onRetry?: () => void;
  className?: string;
};

export function ErrorState({ title = "Something went wrong", error, onRetry, className }: ErrorStateProps) {
  return (
    <div
      role="alert"
      className={cn("flex flex-col items-center gap-3 rounded-2xl border border-dashed px-6 py-10 text-center", className)}
    >
      <span className="flex size-11 items-center justify-center rounded-full bg-destructive/10">
        <CircleAlert aria-hidden className="size-5 text-destructive-strong" />
      </span>
      <div className="space-y-1">
        <p className="font-semibold">{title}</p>
        <p className="text-sm text-muted-foreground">{errorMessage(error)}</p>
      </div>
      {onRetry ? (
        <Button variant="outline" onClick={onRetry}>
          <RotateCw aria-hidden />
          Try again
        </Button>
      ) : null}
    </div>
  );
}
