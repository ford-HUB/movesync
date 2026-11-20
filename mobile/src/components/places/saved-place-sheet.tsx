import { MapPinIcon, SearchIcon, TagIcon } from 'lucide-react-native';
import { Pressable, View } from 'react-native';

import { BottomSheet } from '@/components/shared/bottom-sheet';
import { FilterChips } from '@/components/shared/filter-chips';
import { FormInput } from '@/components/shared/form-input';
import { FormSection } from '@/components/shared/form-section';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { SAVED_PLACE_KIND_OPTIONS } from '@/constants/saved-places';
import type { Place, SavedPlaceKind } from '@/types/transit';

type SavedPlaceSheetProps = {
  open: boolean;
  onClose: () => void;
  isEditing: boolean;
  kind: SavedPlaceKind;
  onKindChange: (kind: SavedPlaceKind) => void;
  label: string;
  onLabelChange: (label: string) => void;
  place: Place | null;
  onPlaceChange: (place: Place | null) => void;
  query: string;
  onQueryChange: (query: string) => void;
  results: Place[];
  error: string | null;
  busy: boolean;
  onSubmit: () => void;
  onRemove?: () => void;
};

export function SavedPlaceSheet(props: SavedPlaceSheetProps) {
  const { open, onClose, isEditing, place, busy, error, onRemove } = props;

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title={isEditing ? 'Edit Place' : 'Add Place'}
      footer={
        <>
          <Button onPress={props.onSubmit} disabled={busy}>
            <Text>{busy ? 'Saving…' : 'Save Place'}</Text>
          </Button>
          {!!onRemove && (
            <Button variant="outlineDestructive" onPress={onRemove} disabled={busy}>
              <Text className="text-destructive-strong">Remove Place</Text>
            </Button>
          )}
        </>
      }>
      <View className="gap-6 pb-2">
        <FormSection title="Type">
          <FilterChips options={SAVED_PLACE_KIND_OPTIONS} value={props.kind} onChange={props.onKindChange} />
        </FormSection>

        <FormInput
          label="Name"
          icon={TagIcon}
          placeholder="e.g. Lola's House"
          value={props.label}
          onChangeText={props.onLabelChange}
          maxLength={30}
        />

        <FormSection title="Location">
          {place ? (
            <View className="flex-row items-center gap-3 rounded-2xl border border-primary bg-accent p-4">
              <Icon as={MapPinIcon} size={20} className="text-primary-strong" />
              <View className="flex-1">
                <Text className="text-base font-semibold">{place.name}</Text>
                <Text variant="muted" className="text-sm">
                  {place.area}
                </Text>
              </View>
              <Pressable
                onPress={() => props.onPlaceChange(null)}
                accessibilityRole="button"
                accessibilityLabel="Change location"
                hitSlop={8}>
                <Text className="text-sm font-semibold text-primary-strong">Change</Text>
              </Pressable>
            </View>
          ) : (
            <View className="gap-2">
              <FormInput
                icon={SearchIcon}
                placeholder="Search a place in Metro Cebu"
                value={props.query}
                onChangeText={props.onQueryChange}
                autoCorrect={false}
              />
              <View className="overflow-hidden rounded-2xl border border-border">
                {props.results.map((result, index) => (
                  <Pressable
                    key={result.id}
                    onPress={() => props.onPlaceChange(result)}
                    accessibilityRole="button"
                    accessibilityLabel={`${result.name}, ${result.area}`}
                    className={
                      index === props.results.length - 1
                        ? 'min-h-14 flex-row items-center gap-3 px-4 py-3 active:bg-muted'
                        : 'min-h-14 flex-row items-center gap-3 border-b border-border px-4 py-3 active:bg-muted'
                    }>
                    <Icon as={MapPinIcon} size={18} className="text-muted-foreground" />
                    <View className="flex-1">
                      <Text className="text-base">{result.name}</Text>
                      <Text variant="muted" className="text-xs">
                        {result.area}
                      </Text>
                    </View>
                  </Pressable>
                ))}
                {props.results.length === 0 && (
                  <Text variant="muted" className="px-4 py-4 text-center text-sm">
                    No places found. Try another name.
                  </Text>
                )}
              </View>
            </View>
          )}
        </FormSection>

        {!!error && (
          <Text accessibilityRole="alert" className="text-center text-sm text-destructive-strong">
            {error}
          </Text>
        )}
      </View>
    </BottomSheet>
  );
}
