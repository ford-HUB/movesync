"use client";

import { useAuth } from "@clerk/nextjs";
import { QueryClientProvider } from "@tanstack/react-query";
import { useState, type ReactNode } from "react";

import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ROUTES } from "@/config/routes";
import { configureApiAuth } from "@/lib/api/api-client";
import { createQueryClient } from "@/lib/query-client";

function ApiAuthBridge() {
  const { getToken, signOut } = useAuth();

  configureApiAuth({
    getToken: () => getToken(),
    onUnauthorized: () => {
      void signOut({ redirectUrl: `${ROUTES.signIn}?reason=session-expired` });
    },
  });

  return null;
}

export function AppProviders({ children }: { children: ReactNode }) {
  const [queryClient] = useState(createQueryClient);

  return (
    <QueryClientProvider client={queryClient}>
      <ApiAuthBridge />
      <TooltipProvider delayDuration={200}>{children}</TooltipProvider>
      <Toaster position="top-right" richColors closeButton />
    </QueryClientProvider>
  );
}
