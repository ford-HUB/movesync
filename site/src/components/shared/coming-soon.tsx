import { Construction, type LucideIcon } from "lucide-react";
import Link from "next/link";

import { PageHeader } from "@/components/layout/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ROUTES } from "@/config/routes";

export function ComingSoon({ title, description, icon = Construction }: { title: string; description: string; icon?: LucideIcon }) {
  return (
    <>
      <PageHeader title={title} description={description} />
      <Card>
        <EmptyState
          icon={icon}
          title={`${title} is planned for a later phase`}
          description="This phase covers administrator access and driver application approval. This module isn't available yet."
          action={
            <Button asChild variant="outline">
              <Link href={ROUTES.applications}>Go to Driver Applications</Link>
            </Button>
          }
        />
      </Card>
    </>
  );
}
