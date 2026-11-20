import type { Place, SavedPlace } from '@/types/transit';

/** Mock Metro Cebu places for trip planning (design data — coordinates are approximate). */
export const MOCK_PLACES: Place[] = [
  { id: 'p-sm-cebu', name: 'SM City Cebu', area: 'North Reclamation, Cebu City', coord: { lat: 10.3115, lng: 123.918 } },
  { id: 'p-pacific-mall', name: 'Pacific Mall', area: 'Mandaue City', coord: { lat: 10.33, lng: 123.94 } },
  { id: 'p-mandaue-hall', name: 'Mandaue City Hall', area: 'Centro, Mandaue City', coord: { lat: 10.3236, lng: 123.9418 } },
  { id: 'p-shangrila', name: 'Shangri-La Mactan', area: 'Punta Engaño, Lapu-Lapu City', coord: { lat: 10.306, lng: 123.988 } },
  { id: 'p-lapulapu-terminal', name: 'Lapu-Lapu Terminal', area: 'Poblacion, Lapu-Lapu City', coord: { lat: 10.2985, lng: 123.996 } },
  { id: 'p-mactan-market', name: 'Mactan Market', area: 'Mactan, Lapu-Lapu City', coord: { lat: 10.3112, lng: 123.9545 } },
  { id: 'p-maribago', name: 'Maribago', area: 'Lapu-Lapu City', coord: { lat: 10.3135, lng: 123.979 } },
  { id: 'p-pusok', name: 'Pusok', area: 'Lapu-Lapu City', coord: { lat: 10.3215, lng: 123.969 } },
  { id: 'p-fernan-bridge', name: 'Marcelo Fernan Bridge', area: 'Mandaue – Lapu-Lapu', coord: { lat: 10.3257, lng: 123.9667 } },
  { id: 'p-colon', name: 'Colon Street', area: 'Downtown, Cebu City', coord: { lat: 10.2964, lng: 123.9006 } },
  { id: 'p-talisay', name: 'Talisay City Hall', area: 'Poblacion, Talisay City', coord: { lat: 10.2447, lng: 123.8494 } },
  { id: 'p-consolacion', name: 'SM City Consolacion', area: 'Lamac, Consolacion', coord: { lat: 10.3766, lng: 123.9573 } },
  { id: 'p-cordova', name: 'Cordova Public Market', area: 'Poblacion, Cordova', coord: { lat: 10.2522, lng: 123.9496 } },
  { id: 'p-opao', name: 'Opao', area: 'Mandaue City', coord: { lat: 10.3296, lng: 123.9505 } },
  { id: 'p-paknaan', name: 'Paknaan', area: 'Mandaue City', coord: { lat: 10.3345, lng: 123.9465 } },
  { id: 'p-sampaguita', name: 'Sampaguita St.', area: 'Lapu-Lapu City', coord: { lat: 10.315, lng: 123.9605 } },
];

export const POPULAR_PLACE_IDS = ['p-sm-cebu', 'p-pacific-mall', 'p-shangrila', 'p-mandaue-hall', 'p-colon', 'p-lapulapu-terminal'];

const byId = (id: string) => MOCK_PLACES.find((p) => p.id === id)!;

export const MOCK_SAVED_PLACES: SavedPlace[] = [
  { id: 'saved-home', label: 'Home', kind: 'home', place: byId('p-maribago') },
  { id: 'saved-work', label: 'Work', kind: 'work', place: byId('p-pacific-mall') },
  { id: 'saved-school', label: 'School', kind: 'school', place: byId('p-colon') },
  { id: 'saved-lola', label: "Lola's House", kind: 'other', place: byId('p-talisay') },
];
