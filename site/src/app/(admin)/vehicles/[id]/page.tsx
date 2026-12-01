import type { Metadata } from "next";

import { VehicleDetailView } from "@/features/vehicles/components/vehicle-detail-view";

export const metadata: Metadata = { title: "Vehicle" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <VehicleDetailView id={id} />;
}
