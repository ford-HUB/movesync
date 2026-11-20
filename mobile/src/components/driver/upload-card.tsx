import { FileTextIcon, UploadIcon, type LucideIcon } from 'lucide-react-native';
import { Pressable, View } from 'react-native';

import { CheckBadge } from '@/components/shared/check-badge';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { cn } from '@/lib/utils';

type UploadCardProps = {
  title: string;
  hint: string;
  icon?: LucideIcon;
  fileName?: string;
  onPress: () => void;
  error?: boolean;
};

/**
 * Upload card: tinted icon tile, title, hint; green check once uploaded.
 * Design phase: tapping simulates the upload (no picker / no backend).
 */
export function UploadCard({ title, hint, icon = FileTextIcon, fileName, onPress, error }: UploadCardProps) {
  const uploaded = !!fileName;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${title}. ${uploaded ? `Uploaded ${fileName}. Tap to remove.` : `Not uploaded. ${hint}`}`}
      className={cn(
        'flex-row items-start gap-4 rounded-2xl border bg-card p-4 active:bg-muted',
        error && !uploaded ? 'border-destructive' : 'border-border'
      )}>
      <View className="size-12 items-center justify-center rounded-xl bg-accent">
        <Icon as={icon} size={24} className="text-primary-strong" />
      </View>
      <View className="flex-1 gap-1">
        <Text className="text-base font-semibold">{title}</Text>
        <Text variant="muted" className="leading-5">
          {uploaded ? fileName : hint}
        </Text>
        {!uploaded && (
          <View className="mt-1 flex-row items-center gap-1.5">
            <Icon as={UploadIcon} size={14} className="text-primary-strong" />
            <Text className="text-xs font-semibold text-primary-strong">Tap to upload</Text>
          </View>
        )}
      </View>
      {uploaded && <CheckBadge />}
    </Pressable>
  );
}
