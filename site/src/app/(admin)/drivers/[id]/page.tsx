import type { Metadata } from "next";

import { DriverDetailView } from "@/features/drivers/components/driver-detail-view";

export const metadata: Metadata = { title: "Driver" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <DriverDetailView id={id} />;
}
