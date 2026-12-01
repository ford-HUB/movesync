"use client";

import { useClerk } from "@clerk/nextjs";
import { useQueryClient } from "@tanstack/react-query";
import { ChevronDown, LogOut } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Fragment, useCallback } from "react";
import { toast } from "sonner";

import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Separator } from "@/components/ui/separator";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { findNavItem } from "@/config/navigation";
import { ROUTES } from "@/config/routes";
import { applicationKeys } from "@/features/applications/hooks/application-keys";
import { useCurrentAdmin } from "@/features/auth/components/admin-gate";
import { NotificationBell } from "@/features/notifications/components/notification-bell";
import type { AdminNotification } from "@/features/notifications/schemas/notification-schemas";
import { initials } from "@/lib/format";

import { useBreadcrumbContext } from "./breadcrumb-context";

function useBreadcrumbs() {
  const pathname = usePathname();
  const { detailLabel } = useBreadcrumbContext();
  const section = findNavItem(pathname);
  if (!section) return [];

  const crumbs = [{ label: section.title, href: section.href }];
  if (pathname !== section.href) crumbs.push({ label: detailLabel ?? "Details", href: pathname });
  return crumbs;
}

export function AppHeader() {
  const crumbs = useBreadcrumbs();
  const admin = useCurrentAdmin();
  const { signOut } = useClerk();
  const queryClient = useQueryClient();
  const router = useRouter();

  const handleArrived = useCallback(
    (fresh: AdminNotification[]) => {
      void queryClient.invalidateQueries({ queryKey: applicationKeys.all });
      const [latest] = fresh;
      const applicationId = latest.applicationId;
      toast(fresh.length > 1 ? `${fresh.length} new notifications` : latest.title, {
        description: fresh.length > 1 ? undefined : latest.body,
        action:
          fresh.length === 1 && applicationId
            ? { label: "Review", onClick: () => router.push(ROUTES.application(applicationId)) }
            : undefined,
      });
    },
    [queryClient, router],
  );

  const handleSignOut = async () => {
    await signOut({ redirectUrl: `${ROUTES.signIn}?reason=signed-out` });
    queryClient.clear();
  };

  return (
    <header className="sticky top-0 z-20 flex h-16 shrink-0 items-center gap-3 border-b bg-background/95 px-4 backdrop-blur sm:px-6">
      <SidebarTrigger className="-ml-1 md:hidden" />
      <Separator orientation="vertical" className="h-5 md:hidden" />

      <Breadcrumb className="min-w-0 flex-1">
        <BreadcrumbList>
          {crumbs.map((crumb, index) => {
            const isLast = index === crumbs.length - 1;
            return (
              <Fragment key={crumb.href}>
                {index > 0 ? <BreadcrumbSeparator /> : null}
                <BreadcrumbItem className="min-w-0">
                  {isLast ? (
                    <BreadcrumbPage className="truncate font-semibold">{crumb.label}</BreadcrumbPage>
                  ) : (
                    <BreadcrumbLink asChild>
                      <Link href={crumb.href}>{crumb.label}</Link>
                    </BreadcrumbLink>
                  )}
                </BreadcrumbItem>
              </Fragment>
            );
          })}
        </BreadcrumbList>
      </Breadcrumb>

      <NotificationBell onArrived={handleArrived} />

      <DropdownMenu>
        <DropdownMenuTrigger className="flex items-center gap-2.5 rounded-full py-1 pr-2 pl-1 outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50">
          <Avatar className="size-8">
            <AvatarFallback className="bg-accent text-xs font-semibold text-accent-foreground">
              {initials(admin.fullName)}
            </AvatarFallback>
          </Avatar>
          <span className="hidden text-left leading-tight sm:block">
            <span className="block text-sm font-semibold">{admin.fullName}</span>
            <span className="block text-xs text-muted-foreground">System Administrator</span>
          </span>
          <ChevronDown aria-hidden className="size-4 text-muted-foreground" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-60">
          <DropdownMenuLabel className="font-normal">
            <span className="block text-sm font-semibold">{admin.fullName}</span>
            {admin.email ? <span className="block truncate text-xs text-muted-foreground">{admin.email}</span> : null}
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem variant="destructive" onSelect={() => void handleSignOut()}>
            <LogOut aria-hidden />
            Sign out
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </header>
  );
}
