import type { Metadata } from "next";

import { TripDetailView } from "@/features/trips/components/trip-detail-view";

export const metadata: Metadata = { title: "Trip" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <TripDetailView id={id} />;
}
