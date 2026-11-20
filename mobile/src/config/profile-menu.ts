import type { Href } from 'expo-router';
import {
  BellIcon,
  BusFrontIcon,
  CircleHelpIcon,
  FileTextIcon,
  HistoryIcon,
  InfoIcon,
  KeyRoundIcon,
  MapPinnedIcon,
  RouteIcon,
  SettingsIcon,
  UserIcon,
  UserPenIcon,
  type LucideIcon,
} from 'lucide-react-native';

import { ROUTES } from '@/constants/routes';

export type ProfileMenuItem = {
  id: string;
  icon: LucideIcon;
  title: string;
  href: Href;
  subtitle?: string;
  subtitleClassName?: string;
  // Tab routes use router.navigate so the tab bar switches instead of stacking a copy.
  isTab?: boolean;
};

export type ProfileMenuSection = {
  id: string;
  title: string;
  items: ProfileMenuItem[];
};

export const COMMUTER_PROFILE_MENU: ProfileMenuSection[] = [
  {
    id: 'account',
    title: 'Account & Security',
    items: [
      { id: 'edit-profile', icon: UserPenIcon, title: 'Edit Profile', href: ROUTES.commuterEditProfile },
      { id: 'change-password', icon: KeyRoundIcon, title: 'Change Password', href: ROUTES.commuterChangePassword },
    ],
  },
  {
    id: 'my-commute',
    title: 'My Commute',
    items: [{ id: 'saved-places', icon: MapPinnedIcon, title: 'Saved Places', href: ROUTES.commuterSavedPlaces }],
  },
  {
    id: 'preferences',
    title: 'Preferences',
    items: [
      { id: 'notifications', icon: BellIcon, title: 'Notification Settings', href: ROUTES.commuterSettings },
      { id: 'settings', icon: SettingsIcon, title: 'Settings', href: ROUTES.commuterSettings },
    ],
  },
  {
    id: 'support',
    title: 'Support',
    items: [
      { id: 'help', icon: CircleHelpIcon, title: 'Help & Support', href: ROUTES.commuterHelp },
      { id: 'about', icon: InfoIcon, title: 'About MoveSync', href: ROUTES.commuterAbout },
    ],
  },
];

export function getDriverProfileMenu({ assignedRoute }: { assignedRoute?: string }): ProfileMenuSection[] {
  return [
    {
      id: 'account',
      title: 'Account & Security',
      items: [
        { id: 'information', icon: UserIcon, title: 'My Information', href: ROUTES.driverInformation },
        { id: 'change-password', icon: KeyRoundIcon, title: 'Change Password', href: ROUTES.driverChangePassword },
      ],
    },
    {
      id: 'vehicle-trips',
      title: 'Vehicle & Trips',
      items: [
        { id: 'vehicle', icon: BusFrontIcon, title: 'My Vehicle', href: ROUTES.driverVehicle, isTab: true },
        {
          id: 'assigned-route',
          icon: RouteIcon,
          title: 'Assigned Route',
          href: ROUTES.driverAssignedRoute,
          subtitle: assignedRoute,
          subtitleClassName: 'font-semibold text-primary-strong',
        },
        { id: 'trip-history', icon: HistoryIcon, title: 'Trip History', href: ROUTES.driverTrips, isTab: true },
        { id: 'documents', icon: FileTextIcon, title: 'Documents', href: ROUTES.driverDocuments },
      ],
    },
    {
      id: 'preferences',
      title: 'Preferences',
      items: [{ id: 'settings', icon: SettingsIcon, title: 'Settings', href: ROUTES.driverSettings }],
    },
    {
      id: 'support',
      title: 'Support',
      items: [
        { id: 'help', icon: CircleHelpIcon, title: 'Help & Support', href: ROUTES.driverHelp },
        { id: 'about', icon: InfoIcon, title: 'About MoveSync', href: ROUTES.driverAbout },
      ],
    },
  ];
}
