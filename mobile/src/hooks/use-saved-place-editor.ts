import { useState } from 'react';

import { SAVED_PLACE_KINDS } from '@/constants/saved-places';
import { usePlaceSearch, useRemoveSavedPlace, useSaveSavedPlace } from '@/hooks/use-transit';
import type { Place, SavedPlace, SavedPlaceKind } from '@/types/transit';
import { savedPlaceSchema } from '@/validators/saved-place-schema';

const defaultLabel = (kind: SavedPlaceKind) => (kind === 'other' ? '' : SAVED_PLACE_KINDS[kind].label);

export function useSavedPlaceEditor() {
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<SavedPlace | null>(null);
  const [kind, setKind] = useState<SavedPlaceKind>('home');
  const [label, setLabel] = useState('');
  const [place, setPlace] = useState<Place | null>(null);
  const [query, setQuery] = useState('');
  const [error, setError] = useState<string | null>(null);
  const search = usePlaceSearch(query);
  const save = useSaveSavedPlace();
  const remove = useRemoveSavedPlace();

  const start = (next: { editing: SavedPlace | null; kind: SavedPlaceKind; label: string; place: Place | null }) => {
    setEditing(next.editing);
    setKind(next.kind);
    setLabel(next.label);
    setPlace(next.place);
    setQuery('');
    setError(null);
    setOpen(true);
  };

  const changeKind = (next: SavedPlaceKind) => {
    if (label.trim() === '' || label === defaultLabel(kind)) setLabel(defaultLabel(next));
    setKind(next);
    setError(null);
  };

  const submit = () => {
    const parsed = savedPlaceSchema.safeParse({ kind, label, place });
    if (!parsed.success) return setError(parsed.error.issues[0]?.message ?? 'Check the details and try again.');
    save.mutate(
      { id: editing?.id, ...parsed.data },
      {
        onSuccess: () => setOpen(false),
        onError: () => setError("Couldn't save this place. Please try again."),
      }
    );
  };

  return {
    openNew: (initialKind: SavedPlaceKind = 'other') =>
      start({ editing: null, kind: initialKind, label: defaultLabel(initialKind), place: null }),
    openEdit: (saved: SavedPlace) => start({ editing: saved, kind: saved.kind, label: saved.label, place: saved.place }),
    sheetProps: {
      open,
      onClose: () => setOpen(false),
      isEditing: !!editing,
      kind,
      onKindChange: changeKind,
      label,
      onLabelChange: (value: string) => {
        setLabel(value);
        setError(null);
      },
      place,
      onPlaceChange: (value: Place | null) => {
        setPlace(value);
        setError(null);
      },
      query,
      onQueryChange: setQuery,
      results: (search.data ?? []).slice(0, 5),
      error,
      busy: save.isPending || remove.isPending,
      onSubmit: submit,
      onRemove: editing
        ? () => remove.mutate(editing.id, { onSuccess: () => setOpen(false) })
        : undefined,
    },
  };
}
