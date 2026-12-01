"use client";

import { ChevronDown } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { cn } from "cn";

import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  useSidebar,
} from "@/components/ui/sidebar";
import { NAV_ITEMS, findNavItem, type NavItem } from "@/config/navigation";
import { ROUTES } from "@/config/routes";

const ITEM_CLASS =
  "h-9 rounded-full px-3 text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground data-[active=true]:bg-sidebar-primary data-[active=true]:font-semibold data-[active=true]:text-sidebar-primary-foreground";

export function AppSidebar() {
  const pathname = usePathname();
  const active = findNavItem(pathname);
  const { setOpenMobile } = useSidebar();

  return (
    <Sidebar collapsible="offcanvas" className="border-r-0">
      <SidebarHeader className="px-4 pt-5 pb-3">
        <Link href={ROUTES.dashboard} aria-label="MoveSync Admin home" className="flex items-center">
          <Image src="/brand/logo-horizontal-white.png" alt="MoveSync" width={160} height={47} loading="eager" className="h-9 w-auto" />
        </Link>
      </SidebarHeader>
      <SidebarContent className="px-2">
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu>
              {NAV_ITEMS.map((item) =>
                item.children ? (
                  <NavGroup key={item.title} item={item} activeHref={active?.href} onNavigate={() => setOpenMobile(false)} />
                ) : (
                  <SidebarMenuItem key={item.href}>
                    <SidebarMenuButton asChild isActive={active?.href === item.href} className={ITEM_CLASS}>
                      <Link href={item.href} aria-current={active?.href === item.href ? "page" : undefined} onClick={() => setOpenMobile(false)}>
                        <item.icon aria-hidden />
                        <span>{item.title}</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ),
              )}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
    </Sidebar>
  );
}

function NavGroup({ item, activeHref, onNavigate }: { item: NavItem; activeHref?: string; onNavigate: () => void }) {
  const containsActive = item.children?.some((child) => child.href === activeHref) ?? false;
  const [open, setOpen] = useState(true);
  const expanded = open || containsActive;
  const id = `nav-group-${item.title.toLowerCase()}`;

  return (
    <SidebarMenuItem>
      <SidebarMenuButton
        type="button"
        aria-expanded={expanded}
        aria-controls={id}
        onClick={() => setOpen(!expanded)}
        className={cn(ITEM_CLASS, containsActive && "font-semibold")}
      >
        <item.icon aria-hidden />
        <span>{item.title}</span>
        <ChevronDown aria-hidden className={cn("ml-auto transition-transform", expanded && "rotate-180")} />
      </SidebarMenuButton>
      {expanded ? (
        <SidebarMenuSub id={id} className="border-sidebar-foreground/15">
          {item.children?.map((child) => {
            const isActive = child.href === activeHref;
            return (
              <SidebarMenuSubItem key={child.href}>
                <SidebarMenuSubButton
                  asChild
                  isActive={isActive}
                  className="h-8 rounded-full px-3 text-sidebar-foreground hover:bg-sidebar-accent data-active:bg-sidebar-primary data-active:font-semibold data-active:text-sidebar-primary-foreground [&>svg]:text-current"
                >
                  <Link href={child.href} aria-current={isActive ? "page" : undefined} onClick={onNavigate}>
                    <child.icon aria-hidden />
                    <span>{child.title}</span>
                  </Link>
                </SidebarMenuSubButton>
              </SidebarMenuSubItem>
            );
          })}
        </SidebarMenuSub>
      ) : null}
    </SidebarMenuItem>
  );
}
