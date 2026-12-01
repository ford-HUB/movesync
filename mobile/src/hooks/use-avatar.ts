import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';

import { useApiToken } from '@/hooks/use-driver-application';
import { userKeys } from '@/hooks/use-profile';
import { pickAvatarPhoto, type PhotoSource } from '@/services/avatar-photo-picker';
import { userService } from '@/services/user-service';
import type { AvatarChange, ProfileAvatar } from '@/types/user';

export function useUpdateAvatar() {
  const token = useApiToken();
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (change: AvatarChange) => {
      const value = await token();
      switch (change.kind) {
        case 'photo':
          return userService.uploadAvatarPhoto(value, change.file);
        case 'preset':
          return userService.setAvatarPreset(value, change.presetId);
        case 'remove':
          return userService.removeAvatar(value);
      }
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: userKeys.all }),
  });
}

export function useAvatarEditor(current: ProfileAvatar | null | undefined) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const update = useUpdateAvatar();

  const apply = (change: AvatarChange) => {
    setError(null);
    update.mutate(change, {
      onSuccess: () => setOpen(false),
      onError: () => setError("Couldn't update your photo. Please try again."),
    });
  };

  const pickPhoto = async (source: PhotoSource) => {
    setError(null);
    const result = await pickAvatarPhoto(source);
    if (!result) return;
    if (!result.ok) return setError(result.error);
    apply({ kind: 'photo', file: result.file });
  };

  return {
    uploading: update.isPending,
    openSheet: () => {
      setError(null);
      setOpen(true);
    },
    sheetProps: {
      open,
      onClose: () => setOpen(false),
      current: current ?? null,
      error,
      busy: update.isPending,
      onPickPhoto: pickPhoto,
      onSelectPreset: (presetId: string) => apply({ kind: 'preset', presetId }),
      onRemove: () => apply({ kind: 'remove' }),
    },
  };
}
