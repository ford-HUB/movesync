import { BriefcaseIcon, GraduationCapIcon, HouseIcon, MapPinIcon, type LucideIcon } from 'lucide-react-native';

import type { SavedPlaceKind } from '@/types/transit';

export const SAVED_PLACE_KINDS: Record<SavedPlaceKind, { label: string; icon: LucideIcon }> = {
  home: { label: 'Home', icon: HouseIcon },
  work: { label: 'Work', icon: BriefcaseIcon },
  school: { label: 'School', icon: GraduationCapIcon },
  other: { label: 'Other', icon: MapPinIcon },
};

export const SAVED_PLACE_KIND_OPTIONS = (Object.keys(SAVED_PLACE_KINDS) as SavedPlaceKind[]).map((value) => ({
  value,
  label: SAVED_PLACE_KINDS[value].label,
}));
