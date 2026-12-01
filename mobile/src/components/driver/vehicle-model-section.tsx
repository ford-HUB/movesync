import { BoxIcon } from 'lucide-react-native';
import { useState } from 'react';
import { View } from 'react-native';

import { StatusBadge } from '@/components/shared/status-badge';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import type { StatusTone } from '@/constants/status';
import { useMyVehicleModel, useUploadVehicleModel } from '@/hooks/use-vehicle-model';
import { pickModelFile } from '@/services/model-file-picker';
import type { VehicleModelFile } from '@/validators/vehicle-model-schema';

const SUBMISSION_META: Record<VehicleModelFile['status'], { label: string; tone: StatusTone }> = {
  pending_verification: { label: 'Waiting for review', tone: 'warning' },
  verified: { label: 'Approved', tone: 'success' },
  correction_required: { label: 'Needs correction', tone: 'warning' },
  invalid: { label: 'Not approved', tone: 'destructive' },
};

export function VehicleModelSection() {
  const { data: state, error: loadError } = useMyVehicleModel();
  const upload = useUploadVehicleModel();
  const [pickError, setPickError] = useState<string>();

  const choose = async () => {
    const result = await pickModelFile();
    if (!result.ok) return setPickError(result.error ?? undefined);
    setPickError(undefined);
    upload.mutate(result.file);
  };

  const submission = state?.submission ?? null;
  const message = pickError ?? upload.error?.message ?? (loadError ? loadError.message : undefined);

  return (
    <View className="gap-3 rounded-2xl border border-border bg-card p-4">
      <View className="flex-row items-center gap-3">
        <View className="size-11 items-center justify-center rounded-xl bg-accent">
          <Icon as={BoxIcon} size={22} className="text-primary-strong" />
        </View>
        <View className="flex-1 gap-0.5">
          <Text className="text-base font-semibold">3D Model</Text>
          <Text variant="muted" className="text-sm leading-5">
            {state?.active
              ? `Commuters see your model on the map (${state.active.fileName}).`
              : 'Not added yet. Commuters see the standard model for your vehicle type.'}
          </Text>
        </View>
      </View>

      {submission && (
        <View className="gap-1.5 rounded-xl bg-muted p-3">
          <View className="flex-row flex-wrap items-center gap-2">
            <Text className="text-sm font-semibold">New model</Text>
            <StatusBadge {...SUBMISSION_META[submission.status]} />
          </View>
          <Text variant="muted" className="text-sm">
            {submission.fileName}
          </Text>
          {submission.statusReason && <Text className="text-sm">Administrator: {submission.statusReason}</Text>}
          {submission.status === 'pending_verification' && (
            <Text variant="muted" className="text-xs">
              Your current model stays on the map until this one is approved.
            </Text>
          )}
        </View>
      )}

      <Text variant="muted" className="text-xs leading-4">
        Upload a .ply mesh from a 3D scan app (point clouds and splats are not accepted), up to 5 MB.
      </Text>
      {!!message && <Text className="text-xs text-destructive-strong">{message}</Text>}
      <Button variant="outline" onPress={() => void choose()} disabled={!state || upload.isPending}>
        <Text>{upload.isPending ? 'Uploading…' : state?.active || submission ? 'Replace 3D Model' : 'Add 3D Model'}</Text>
      </Button>
    </View>
  );
}
