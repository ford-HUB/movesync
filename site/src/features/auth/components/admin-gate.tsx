"use client";

import { useAuth } from "@clerk/nextjs";
import { useQueryClient } from "@tanstack/react-query";
import { usePathname, useRouter } from "next/navigation";
import { createContext, useContext, useEffect, type ReactNode } from "react";

import { ErrorState } from "@/components/shared/error-state";
import { Skeleton } from "@/components/ui/skeleton";
import { ROUTES } from "@/config/routes";
import { ApiError } from "@/lib/api/api-error";

import { useAdminSession } from "../hooks/use-admin-session";
import type { AdminProfile } from "../schemas/auth-schemas";

const AdminContext = createContext<AdminProfile | null>(null);

export function useCurrentAdmin(): AdminProfile {
  const admin = useContext(AdminContext);
  if (!admin) throw new Error("useCurrentAdmin must be used inside <AdminGate>");
  return admin;
}

function forbiddenReason(error: unknown) {
  if (!(error instanceof ApiError) || !error.isForbidden) return null;
  return /suspended/i.test(error.message) ? "suspended" : "not-authorized";
}

export function AdminGate({ children }: { children: ReactNode }) {
  const { isLoaded, isSignedIn, signOut } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const queryClient = useQueryClient();
  const session = useAdminSession(Boolean(isLoaded && isSignedIn));
  const denied = forbiddenReason(session.error);

  useEffect(() => {
    if (isLoaded && !isSignedIn) {
      queryClient.clear();
      router.replace(`${ROUTES.signIn}?redirect_url=${encodeURIComponent(pathname)}`);
    }
  }, [isLoaded, isSignedIn, pathname, queryClient, router]);

  useEffect(() => {
    if (!denied) return;
    queryClient.clear();
    void signOut({ redirectUrl: `${ROUTES.signIn}?reason=${denied}` });
  }, [denied, queryClient, signOut]);

  if (session.data) {
    return <AdminContext.Provider value={session.data}>{children}</AdminContext.Provider>;
  }

  if (session.error && !denied && !(session.error instanceof ApiError && session.error.isUnauthorized)) {
    return (
      <div className="flex min-h-svh items-center justify-center bg-muted p-6">
        <ErrorState
          title="We couldn't verify your administrator access"
          error={session.error}
          onRetry={() => void session.refetch()}
          className="max-w-md bg-card"
        />
      </div>
    );
  }

  return <ShellSkeleton />;
}

export function ShellSkeleton() {
  return (
    <div className="flex min-h-svh" aria-busy="true" aria-label="Checking administrator access">
      <div className="hidden w-64 shrink-0 bg-sidebar p-4 md:block">
        <Skeleton className="mb-8 h-9 w-36 bg-sidebar-accent" />
        {Array.from({ length: 7 }, (_, index) => (
          <Skeleton key={index} className="mb-3 h-8 w-full bg-sidebar-accent" />
        ))}
      </div>
      <div className="flex-1 bg-muted p-6">
        <Skeleton className="mb-6 h-8 w-48" />
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }, (_, index) => (
            <Skeleton key={index} className="h-28 rounded-2xl" />
          ))}
        </div>
      </div>
    </div>
  );
}
