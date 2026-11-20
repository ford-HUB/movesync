import type { NearbyStop, TransitRoute } from '@/types/transit';

/** Mock Metro Cebu routes (design data — not real geometry). */
export const MOCK_ROUTES: TransitRoute[] = [
  {
    id: 'r-lapulapu',
    code: '04B',
    vehicleType: 'jeepney',
    name: 'To Lapu-Lapu',
    origin: 'Mactan Market',
    destination: 'Lapu-Lapu Terminal',
    direction: 'Lapu-Lapu (East)',
    distanceKm: 6.2,
    stops: [
      { id: 's-mactan-market', name: 'Mactan Market', coord: { lat: 10.3112, lng: 123.9545 } },
      { id: 's-sampaguita', name: 'Sampaguita St.', coord: { lat: 10.315, lng: 123.9605 } },
      { id: 's-pusok', name: 'Pusok', coord: { lat: 10.3215, lng: 123.969 } },
      { id: 's-maribago', name: 'Maribago', coord: { lat: 10.3135, lng: 123.979 } },
      { id: 's-shangrila', name: 'Shangri-La', coord: { lat: 10.306, lng: 123.988 } },
      { id: 's-lapulapu-terminal', name: 'Lapu-Lapu Terminal', coord: { lat: 10.2985, lng: 123.996 } },
    ],
  },
  {
    id: 'r-cebu-city',
    code: '12',
    vehicleType: 'bus',
    name: 'To Cebu City',
    origin: 'Pusok',
    destination: 'SM City Cebu',
    direction: 'Cebu City (West)',
    distanceKm: 9.8,
    stops: [
      { id: 's-pusok-2', name: 'Pusok', coord: { lat: 10.3215, lng: 123.969 } },
      { id: 's-fernan-bridge', name: 'Marcelo Fernan Bridge', coord: { lat: 10.3257, lng: 123.9667 } },
      { id: 's-pacific-mall', name: 'Pacific Mall', coord: { lat: 10.33, lng: 123.94 } },
      { id: 's-sm-cebu', name: 'SM City Cebu', coord: { lat: 10.3115, lng: 123.918 } },
    ],
  },
  {
    id: 'r-mandaue',
    code: '17C',
    vehicleType: 'jeepney',
    name: 'To Mandaue',
    origin: 'Opao',
    destination: 'Mandaue City Hall',
    direction: 'Mandaue (North)',
    distanceKm: 4.3,
    stops: [
      { id: 's-opao', name: 'Opao', coord: { lat: 10.3296, lng: 123.9505 } },
      { id: 's-centro', name: 'Centro', coord: { lat: 10.3268, lng: 123.944 } },
      { id: 's-paknaan', name: 'Paknaan', coord: { lat: 10.3345, lng: 123.9465 } },
      { id: 's-mandaue-hall', name: 'Mandaue City Hall', coord: { lat: 10.3236, lng: 123.9418 } },
    ],
  },
  {
    id: 'r-talisay',
    code: '06',
    vehicleType: 'bus',
    name: 'To Talisay',
    origin: 'SM City Cebu',
    destination: 'Talisay City',
    direction: 'Talisay (South)',
    distanceKm: 14.1,
    stops: [
      { id: 's-sm-cebu-2', name: 'SM City Cebu', coord: { lat: 10.3115, lng: 123.918 } },
      { id: 's-colon', name: 'Colon', coord: { lat: 10.2964, lng: 123.9006 } },
      { id: 's-talisay', name: 'Talisay City', coord: { lat: 10.2447, lng: 123.8494 } },
    ],
  },
  {
    id: 'r-consolacion',
    code: '21D',
    vehicleType: 'jeepney',
    name: 'To Consolacion',
    origin: 'Mandaue City Hall',
    destination: 'Consolacion',
    direction: 'Consolacion (North)',
    distanceKm: 8.6,
    stops: [
      { id: 's-mandaue-hall-2', name: 'Mandaue City Hall', coord: { lat: 10.3236, lng: 123.9418 } },
      { id: 's-consolacion', name: 'Consolacion', coord: { lat: 10.3766, lng: 123.9573 } },
    ],
  },
  {
    id: 'r-cordova',
    code: '03',
    vehicleType: 'uv_express',
    name: 'To Cordova',
    origin: 'Pusok',
    destination: 'Cordova',
    direction: 'Cordova (South)',
    distanceKm: 9.4,
    stops: [
      { id: 's-pusok-3', name: 'Pusok', coord: { lat: 10.3215, lng: 123.969 } },
      { id: 's-cordova', name: 'Cordova', coord: { lat: 10.2522, lng: 123.9496 } },
    ],
  },
  {
    id: 'r-opao-mandaue',
    code: '05M',
    vehicleType: 'jeepney',
    name: 'Opao – Mandaue',
    origin: 'Opao',
    destination: 'Mandaue',
    direction: 'Mandaue (West)',
    distanceKm: 5.1,
    stops: [
      { id: 's-opao-2', name: 'Opao', coord: { lat: 10.3296, lng: 123.9505 } },
      { id: 's-ouano', name: 'Ouano Ave.', coord: { lat: 10.3318, lng: 123.9455 } },
      { id: 's-centro-2', name: 'Centro', coord: { lat: 10.3268, lng: 123.944 } },
      { id: 's-mandaue-2', name: 'Mandaue City Hall', coord: { lat: 10.3236, lng: 123.9418 } },
    ],
  },
];

/** Rider's mock location (near Sampaguita St., Lapu-Lapu). */
export const MOCK_USER_LOCATION = { lat: 10.316, lng: 123.959 };

/** Degrees clockwise from north (heading west-north-west). */
export const MOCK_USER_HEADING = 290;

export const MOCK_NEARBY_STOPS: NearbyStop[] = [
  { id: 's-mactan-market', name: 'Mactan Market', distanceKm: 0.3, coord: { lat: 10.3112, lng: 123.9545 } },
  { id: 's-sampaguita', name: 'Sampaguita St.', distanceKm: 0.6, coord: { lat: 10.315, lng: 123.9605 } },
  { id: 's-pusok', name: 'Pusok', distanceKm: 1.2, coord: { lat: 10.3215, lng: 123.969 } },
  { id: 's-pajo', name: 'Pajo', distanceKm: 1.5, coord: { lat: 10.3161, lng: 123.9613 } },
];
