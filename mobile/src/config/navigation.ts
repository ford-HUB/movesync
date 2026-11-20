import {
  BusFrontIcon,
  HouseIcon,
  MapIcon,
  MapPinIcon,
  RouteIcon,
  UserIcon,
  type LucideIcon,
} from 'lucide-react-native';

export type TabDef = { name: string; title: string; icon: LucideIcon };

/** Commuter tabs: Home · Map · Routes · Profile. */
export const COMMUTER_TABS: TabDef[] = [
  { name: 'home', title: 'Home', icon: HouseIcon },
  { name: 'map', title: 'Map', icon: MapIcon },
  { name: 'routes', title: 'Routes', icon: RouteIcon },
  { name: 'profile', title: 'Profile', icon: UserIcon },
];

/** Driver tabs: Home · Trips · Vehicle · Profile. */
export const DRIVER_TABS: TabDef[] = [
  { name: 'home', title: 'Home', icon: HouseIcon },
  { name: 'trips', title: 'Trips', icon: MapPinIcon },
  { name: 'vehicle', title: 'Vehicle', icon: BusFrontIcon },
  { name: 'profile', title: 'Profile', icon: UserIcon },
];
