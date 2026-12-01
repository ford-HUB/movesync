import * as Location from 'expo-location';
import { Platform } from 'react-native';

import { enqueueLocations, flushLocations, setTrackedTripId } from '@/lib/location-queue';
import { useGpsStore } from '@/store/gps-store';
import { LOCATION_TASK } from '@/tasks/location-task';

const UPDATE_INTERVAL_MS = 5_000;
const DISTANCE_INTERVAL_M = 10;

let watcher: Location.LocationSubscription | null = null;

export async function startTripTracking(tripId: string): Promise<void> {
  setTrackedTripId(tripId);
  const store = useGpsStore.getState();
  const foreground = await Location.requestForegroundPermissionsAsync();
  if (!foreground.granted) {
    store.patch({ permission: 'denied' });
    throw new Error('Allow location access so riders can see your vehicle during the trip.');
  }
  store.patch({ servicesEnabled: await Location.hasServicesEnabledAsync() });

  let background = false;
  if (Platform.OS !== 'web') {
    const permission = await Location.requestBackgroundPermissionsAsync();
    background = permission.granted;
  }
  store.patch({ permission: background ? 'background' : 'foreground' });

  if (background) {
    if (!(await Location.hasStartedLocationUpdatesAsync(LOCATION_TASK))) {
      await Location.startLocationUpdatesAsync(LOCATION_TASK, {
        accuracy: Location.Accuracy.High,
        timeInterval: UPDATE_INTERVAL_MS,
        distanceInterval: DISTANCE_INTERVAL_M,
        pausesUpdatesAutomatically: false,
        showsBackgroundLocationIndicator: true,
        foregroundService: {
          notificationTitle: 'MoveSync trip in progress',
          notificationBody: 'Sharing your vehicle location with riders.',
        },
      });
    }
    return;
  }

  watcher?.remove();
  watcher = await Location.watchPositionAsync(
    { accuracy: Location.Accuracy.High, timeInterval: UPDATE_INTERVAL_MS, distanceInterval: DISTANCE_INTERVAL_M },
    (location) => {
      enqueueLocations([location]);
      void flushLocations();
    },
    (reason) => useGpsStore.getState().patch({ lastError: reason })
  );
}

export async function stopTripTracking(): Promise<void> {
  await flushLocations();
  watcher?.remove();
  watcher = null;
  if (Platform.OS !== 'web' && (await Location.hasStartedLocationUpdatesAsync(LOCATION_TASK).catch(() => false))) {
    await Location.stopLocationUpdatesAsync(LOCATION_TASK);
  }
  setTrackedTripId(null);
}
