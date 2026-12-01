import { Suspense, type ReactNode } from "react";

import { AppShell } from "@/components/layout/app-shell";
import { AdminGate, ShellSkeleton } from "@/features/auth/components/admin-gate";

export const instant = false;

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<ShellSkeleton />}>
      <AdminGate>
        <AppShell>{children}</AppShell>
      </AdminGate>
    </Suspense>
  );
}
