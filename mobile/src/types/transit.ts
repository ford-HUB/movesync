/** Coordinates in our own types are { lat, lng }; convert to [lng, lat] only at the map. */
export type LatLng = { lat: number; lng: number };

export type VehicleType = 'jeepney' | 'bus' | 'uv_express';
export type OccupancyStatus = 'available' | 'nearly_full' | 'full';

export type Stop = { id: string; name: string; coord: LatLng };

export type TransitRoute = {
  id: string;
  fareType?: VehicleType | 'modern_jeepney';
  /** Rider-facing label, e.g. "To Lapu-Lapu". */
  name: string;
  /** Route code painted on the vehicle, e.g. "04B". */
  code: string;
  vehicleType: VehicleType;
  origin: string;
  destination: string;
  /** e.g. "Lapu-Lapu (East)". */
  direction: string;
  distanceKm: number;
  stops: Stop[];
};

export type Vehicle = {
  id: string;
  type: VehicleType;
  /** e.g. "Jeepney 04B". */
  name: string;
  plateNumber: string;
  capacity: number;
  modelId: string | null;
  /** Rider-facing occupancy level on the boards' 0–5 scale (0–2 / 3–4 / 5). */
  occupancyLevel: number;
  occupancy: OccupancyStatus;
  routeId: string;
  /** Rider-facing route label, e.g. "To Lapu-Lapu". */
  routeName: string;
  /** e.g. "Near Mactan Market". */
  currentLocation: string;
  coord: LatLng;
  /** Minutes until it reaches the rider's stop. */
  etaMin: number;
  distanceKm: number;
  driverName: string;
  lastUpdatedMin: number;
  /** Index into the route's stops of the stop the vehicle is at / approaching. */
  currentStopIndex: number;
  /** ETA in minutes for each upcoming stop after the current one. */
  stopEtasMin: number[];
  /** Where the vehicle has already been on this trip (live tracking). */
  traveledPath: LatLng[];
};

export type NearbyStop = { id: string; name: string; distanceKm: number; coord: LatLng };

export type AppNotificationKind = 'approaching' | 'route_update' | 'delay' | 'new_route';

export type AppNotification = {
  id: string;
  kind: AppNotificationKind;
  title: string;
  body: string;
  minutesAgo: number;
};

export type RouteSummary = TransitRoute & {
  activeVehicles: number;
  /** Estimated fare in pesos for the shortest and the full ride. */
  fare: { min: number; max: number };
};

export type Place = {
  id: string;
  name: string;
  /** e.g. "Lapu-Lapu City". */
  area: string;
  coord: LatLng;
};

export type SavedPlaceKind = 'home' | 'work' | 'school' | 'other';

export type SavedPlace = { id: string; label: string; kind: SavedPlaceKind; place: Place };

export type SavedPlaceInput = Omit<SavedPlace, 'id'> & { id?: string };

/** A trip end: a chosen place, or the rider's live GPS position. */
export type TripEndpoint = Place | 'current';

export type WalkLeg = {
  kind: 'walk';
  minutes: number;
  distanceKm: number;
  toName: string;
  path: LatLng[];
};

export type RideLeg = {
  kind: 'ride';
  routeId: string;
  routeCode: string;
  vehicleType: VehicleType;
  /** Last stop in the direction of travel. */
  towards: string;
  /** Board and alight stops included. */
  stops: Stop[];
  minutes: number;
  distanceKm: number;
  /** Pesos. */
  fare: number;
  waitMin: number;
  /** Next live vehicle heading to the boarding stop; absent when only the headway is known. */
  nextVehicleId?: string;
  nextVehicleName?: string;
  nextOccupancy?: OccupancyStatus;
};

export type TripLeg = WalkLeg | RideLeg;

export type TripOption = {
  id: string;
  legs: TripLeg[];
  /** Walking + waiting + riding. */
  totalMin: number;
  fare: number;
  walkMin: number;
  transfers: number;
};

/** A stop on the live map; `serves` decides which vehicle glyphs its marker shows. */
export type LiveStop = { id: string; name: string; coord: LatLng; serves: VehicleType[] };

/** Road geometry of a route in its direction of travel, with each stop's distance along it. */
export type LiveLine = {
  routeId: string;
  code: string;
  vehicleType: VehicleType;
  name: string;
  path: LatLng[];
  /** Cumulative km at each path point; `cumKm.at(-1)` is the line length. */
  cumKm: number[];
  stops: { stopId: string; km: number }[];
};

/** Where a simulated vehicle starts on its line and how fast it drives. */
export type FleetSeed = { vehicleId: string; routeId: string; startKm: number; speedKph: number };

export type LiveFleet = { lines: LiveLine[]; stops: LiveStop[]; seeds: FleetSeed[]; vehicles: Vehicle[] };

/** Clockwise from north, degrees. */
export type VehiclePose = { coord: LatLng; bearingDeg: number; km: number };
