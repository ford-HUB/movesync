import { CameraIcon, ImageIcon, Trash2Icon } from 'lucide-react-native';
import { ActivityIndicator, Pressable, View } from 'react-native';

import { BottomSheet } from '@/components/shared/bottom-sheet';
import { ListRow } from '@/components/shared/list-row';
import { PresetAvatar } from '@/components/shared/preset-avatar';
import { Text } from '@/components/ui/text';
import { AVATAR_PRESETS } from '@/constants/avatar-presets';
import { useThemeColors } from '@/hooks/use-theme-colors';
import { cn } from '@/lib/utils';
import type { PhotoSource } from '@/services/avatar-photo-picker';
import type { ProfileAvatar } from '@/types/user';

type AvatarPickerSheetProps = {
  open: boolean;
  onClose: () => void;
  current: ProfileAvatar | null;
  error: string | null;
  busy: boolean;
  onPickPhoto: (source: PhotoSource) => void;
  onSelectPreset: (presetId: string) => void;
  onRemove: () => void;
};

export function AvatarPickerSheet({
  open,
  onClose,
  current,
  error,
  busy,
  onPickPhoto,
  onSelectPreset,
  onRemove,
}: AvatarPickerSheetProps) {
  const colors = useThemeColors();
  const selectedPresetId = current?.kind === 'preset' ? current.presetId : null;

  return (
    <BottomSheet open={open} onClose={onClose} title="Profile Photo">
      <View className="gap-5 pb-2">
        <View className="overflow-hidden rounded-2xl border border-border bg-card">
          <ListRow icon={CameraIcon} title="Take Photo" onPress={busy ? undefined : () => onPickPhoto('camera')} />
          <ListRow
            icon={ImageIcon}
            title="Choose from Gallery"
            className={current ? undefined : 'border-b-0'}
            onPress={busy ? undefined : () => onPickPhoto('library')}
          />
          {!!current && (
            <ListRow
              icon={Trash2Icon}
              title="Remove Photo"
              destructive
              className="border-b-0"
              onPress={busy ? undefined : onRemove}
            />
          )}
        </View>

        <View className="gap-3">
          <Text className="px-1 text-sm font-semibold text-muted-foreground">Or choose an avatar</Text>
          <View className="flex-row flex-wrap justify-between gap-y-4">
            {AVATAR_PRESETS.map((preset) => {
              const selected = preset.id === selectedPresetId;
              return (
                <Pressable
                  key={preset.id}
                  onPress={() => onSelectPreset(preset.id)}
                  disabled={busy}
                  accessibilityRole="radio"
                  accessibilityLabel={preset.label}
                  accessibilityState={{ selected, disabled: busy }}
                  className={cn(
                    'size-[72px] items-center justify-center rounded-full border-2 active:opacity-80',
                    selected ? 'border-primary' : 'border-transparent'
                  )}>
                  <View className="size-16 overflow-hidden rounded-full">
                    <PresetAvatar presetId={preset.id} />
                  </View>
                </Pressable>
              );
            })}
          </View>
        </View>

        {busy && (
          <View className="flex-row items-center justify-center gap-2">
            <ActivityIndicator size="small" color={colors.mutedForeground} />
            <Text variant="muted">Saving…</Text>
          </View>
        )}
        {!!error && (
          <Text accessibilityRole="alert" className="text-center text-sm text-destructive-strong">
            {error}
          </Text>
        )}
      </View>
    </BottomSheet>
  );
}
