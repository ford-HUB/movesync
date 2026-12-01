import {
  BarChart3,
  Bus,
  CarFront,
  ClipboardCheck,
  CreditCard,
  FileStack,
  History,
  LayoutDashboard,
  MapPinned,
  Radar,
  Settings,
  UserRound,
  type LucideIcon,
} from "lucide-react";

import { ROUTES } from "./routes";

export type NavLink = { title: string; href: string; icon: LucideIcon };
export type NavItem = NavLink & { children?: NavLink[] };

export const NAV_ITEMS: NavItem[] = [
  { title: "Dashboard", href: ROUTES.dashboard, icon: LayoutDashboard },
  {
    title: "Registrations",
    href: ROUTES.applications,
    icon: FileStack,
    children: [
      { title: "Driver Requests", href: ROUTES.applications, icon: ClipboardCheck },
      { title: "Vehicle Requests", href: ROUTES.vehicleRequests, icon: CarFront },
    ],
  },
  { title: "Drivers", href: ROUTES.drivers, icon: UserRound },
  { title: "Vehicles", href: ROUTES.vehicles, icon: Bus },
  { title: "Subscriptions", href: ROUTES.subscriptions, icon: CreditCard },
  { title: "Routes", href: ROUTES.routes, icon: MapPinned },
  { title: "Live Fleet", href: ROUTES.liveFleet, icon: Radar },
  { title: "Trips", href: ROUTES.trips, icon: History },
  { title: "Analytics", href: ROUTES.analytics, icon: BarChart3 },
  { title: "Settings", href: ROUTES.settings, icon: Settings },
];

const matches = (pathname: string, href: string) => pathname === href || pathname.startsWith(`${href}/`);

export function findNavItem(pathname: string): NavLink | undefined {
  for (const item of NAV_ITEMS) {
    const child = item.children?.find((link) => matches(pathname, link.href));
    if (child) return child;
    if (!item.children && matches(pathname, item.href)) return item;
  }
  return undefined;
}
