import type { LocationObject } from 'expo-location';
import * as TaskManager from 'expo-task-manager';
import { Platform } from 'react-native';

import { enqueueLocations, flushLocations } from '@/lib/location-queue';

export const LOCATION_TASK = 'movesync-driver-location';

if (Platform.OS !== 'web' && !TaskManager.isTaskDefined(LOCATION_TASK)) {
  TaskManager.defineTask<{ locations: LocationObject[] }>(LOCATION_TASK, async ({ data, error }) => {
    if (error || !data) return;
    enqueueLocations(data.locations);
    await flushLocations();
  });
}
