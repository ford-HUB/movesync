import { z } from 'zod';

export const AVATAR_MAX_BYTES = 5 * 1024 * 1024;

export const AVATAR_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif'] as const;

export const avatarFileSchema = z.object({
  uri: z.string().min(1),
  mimeType: z.enum(AVATAR_MIME_TYPES, { error: 'Use a JPG, PNG, WebP or HEIC photo.' }),
  fileName: z.string().min(1),
  fileSize: z.number().max(AVATAR_MAX_BYTES, 'Photo must be 5 MB or smaller.').optional(),
  // Web only: the browser File from the picker, which FormData needs instead of a uri.
  webFile: z.custom<Blob>().optional(),
});
