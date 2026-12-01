"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

type BreadcrumbContextValue = { detailLabel: string | null; setDetailLabel: (label: string | null) => void };

const BreadcrumbContext = createContext<BreadcrumbContextValue | null>(null);

export function BreadcrumbProvider({ children }: { children: ReactNode }) {
  const [detailLabel, setDetailLabel] = useState<string | null>(null);
  return <BreadcrumbContext.Provider value={{ detailLabel, setDetailLabel }}>{children}</BreadcrumbContext.Provider>;
}

export function useBreadcrumbContext() {
  const context = useContext(BreadcrumbContext);
  if (!context) throw new Error("useBreadcrumbContext must be used inside <BreadcrumbProvider>");
  return context;
}

export function useDetailBreadcrumb(label: string | null | undefined) {
  const { setDetailLabel } = useBreadcrumbContext();
  useEffect(() => {
    setDetailLabel(label ?? null);
    return () => setDetailLabel(null);
  }, [label, setDetailLabel]);
}
