import type { Metadata } from "next";

import { RouteEditorView } from "@/features/routes/components/route-editor-view";

export const metadata: Metadata = { title: "Route" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <RouteEditorView id={id} />;
}
