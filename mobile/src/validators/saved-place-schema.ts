import { z } from 'zod';

import type { Place } from '@/types/transit';

export const savedPlaceSchema = z.object({
  kind: z.enum(['home', 'work', 'school', 'other']),
  label: z.string().trim().min(1, 'Give this place a name.').max(30, 'Keep the name under 30 characters.'),
  place: z.custom<Place>((value) => !!value, 'Choose a location.'),
});
