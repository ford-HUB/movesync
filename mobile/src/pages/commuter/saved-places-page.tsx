import { Image } from 'expo-image';
import { PlusIcon } from 'lucide-react-native';
import { View } from 'react-native';

import { AddSavedPlaceRow, SavedPlaceRow } from '@/components/places/saved-place-row';
import { SavedPlaceSheet } from '@/components/places/saved-place-sheet';
import { FormSection } from '@/components/shared/form-section';
import { LoadingState } from '@/components/shared/misc';
import { Screen } from '@/components/shared/screen';
import { ScreenHeader } from '@/components/shared/screen-header';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { ILLUSTRATIONS } from '@/constants/illustrations';
import { useSavedPlaceEditor } from '@/hooks/use-saved-place-editor';
import { useSavedPlaces } from '@/hooks/use-transit';
import type { SavedPlaceKind } from '@/types/transit';

const PINNED_KINDS: SavedPlaceKind[] = ['home', 'work'];

export function SavedPlacesPage() {
  const { data: savedPlaces } = useSavedPlaces();
  const editor = useSavedPlaceEditor();

  const pinned = PINNED_KINDS.map((kind) => ({ kind, saved: savedPlaces?.find((p) => p.kind === kind) }));
  const others = savedPlaces?.filter((p) => !pinned.some((slot) => slot.saved?.id === p.id)) ?? [];

  return (
    <Screen
      header={<ScreenHeader title="Saved Places" />}
      footer={
        <Button onPress={() => editor.openNew()}>
          <Icon as={PlusIcon} size={18} className="text-primary-foreground" />
          <Text>Add Place</Text>
        </Button>
      }>
      {!savedPlaces ? (
        <LoadingState />
      ) : (
        <View className="gap-6 pt-2">
          <View className="flex-row items-center gap-4 rounded-2xl bg-accent p-4">
            <Image source={ILLUSTRATIONS.map} style={{ width: 64, height: 64 }} contentFit="contain" accessible={false} />
            <Text className="flex-1 text-sm leading-5">
              Save the places you ride to most so you can find jeepneys and buses faster.
            </Text>
          </View>

          <FormSection title="Home & Work">
            <View className="overflow-hidden rounded-2xl border border-border bg-card">
              {pinned.map(({ kind, saved }, index) =>
                saved ? (
                  <SavedPlaceRow
                    key={kind}
                    saved={saved}
                    onPress={() => editor.openEdit(saved)}
                    last={index === pinned.length - 1}
                  />
                ) : (
                  <AddSavedPlaceRow
                    key={kind}
                    kind={kind}
                    onPress={() => editor.openNew(kind)}
                    last={index === pinned.length - 1}
                  />
                )
              )}
            </View>
          </FormSection>

          <FormSection title="Other Places">
            {others.length > 0 ? (
              <View className="overflow-hidden rounded-2xl border border-border bg-card">
                {others.map((saved, index) => (
                  <SavedPlaceRow
                    key={saved.id}
                    saved={saved}
                    onPress={() => editor.openEdit(saved)}
                    last={index === others.length - 1}
                  />
                ))}
              </View>
            ) : (
              <Text variant="muted" className="px-1 text-sm">
                {"No other places yet. Add your school, a relative's house, or anywhere you go often."}
              </Text>
            )}
          </FormSection>
        </View>
      )}
      <SavedPlaceSheet {...editor.sheetProps} />
    </Screen>
  );
}
