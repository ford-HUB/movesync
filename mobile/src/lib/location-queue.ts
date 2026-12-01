import type { LocationObject } from 'expo-location';

import { appStorage } from '@/lib/storage';
import { getSessionToken } from '@/lib/session-token';
import { getTrackingSocket } from '@/lib/tracking-socket';
import { ApiError } from '@/services/api-client';
import { driverService, type LocationPoint } from '@/services/driver-service';
import { useGpsStore } from '@/store/gps-store';

const QUEUE_KEY = 'movesync.location-queue';
const TRIP_KEY = 'movesync.tracking-trip';
const MAX_QUEUE = 2_000;
const BATCH_SIZE = 200;
const SOCKET_ACK_MS = 5_000;

let flushing = false;

function readQueue(): LocationPoint[] {
  try {
    const raw = appStorage.getItem(QUEUE_KEY);
    return typeof raw === 'string' ? (JSON.parse(raw) as LocationPoint[]) : [];
  } catch {
    return [];
  }
}

function writeQueue(points: LocationPoint[]) {
  void appStorage.setItem(QUEUE_KEY, JSON.stringify(points.slice(-MAX_QUEUE)));
  useGpsStore.getState().patch({ queued: Math.min(points.length, MAX_QUEUE) });
}

export function getTrackedTripId(): string | null {
  const raw = appStorage.getItem(TRIP_KEY);
  return typeof raw === 'string' && raw ? raw : null;
}

export function setTrackedTripId(tripId: string | null) {
  if (tripId) void appStorage.setItem(TRIP_KEY, tripId);
  else void appStorage.removeItem(TRIP_KEY);
  if (!tripId) writeQueue([]);
}

export function toPoint(location: LocationObject): LocationPoint {
  const { latitude, longitude, accuracy, speed, heading } = location.coords;
  return {
    lat: latitude,
    lng: longitude,
    accuracy: accuracy !== null && accuracy >= 0 ? accuracy : undefined,
    speed: speed !== null && speed >= 0 ? speed : undefined,
    heading: heading !== null && heading >= 0 && heading <= 360 ? heading : undefined,
    recordedAt: new Date(location.timestamp).toISOString(),
  };
}

export function enqueueLocations(locations: LocationObject[]) {
  if (locations.length === 0) return;
  const latest = locations[locations.length - 1];
  useGpsStore.getState().patch({
    lastFixAt: latest.timestamp,
    lastAccuracy: latest.coords.accuracy ?? null,
    lastFix: { lat: latest.coords.latitude, lng: latest.coords.longitude, heading: latest.coords.heading ?? null },
  });
  writeQueue([...readQueue(), ...locations.map(toPoint)]);
}

async function sendLive(tripId: string, point: LocationPoint): Promise<boolean> {
  const socket = getTrackingSocket();
  if (!socket?.connected) return false;
  try {
    await socket.timeout(SOCKET_ACK_MS).emitWithAck('location:update', { tripId, ...point });
    return true;
  } catch {
    return false;
  }
}

export async function flushLocations(): Promise<void> {
  const tripId = getTrackedTripId();
  if (!tripId || flushing) return;
  flushing = true;
  try {
    let queue = readQueue();
    if (queue.length === 1 && (await sendLive(tripId, queue[0]))) {
      writeQueue([]);
      useGpsStore.getState().patch({ lastSentAt: Date.now(), lastError: null });
      return;
    }
    const token = await getSessionToken();
    if (!token) return;
    while (queue.length > 0) {
      const batch = queue.slice(0, BATCH_SIZE);
      await driverService.sendLocations(token, tripId, batch);
      queue = queue.slice(batch.length);
      writeQueue(queue);
      useGpsStore.getState().patch({ lastSentAt: Date.now(), lastError: null });
    }
  } catch (error) {
    if (error instanceof ApiError && (error.status === 404 || error.status === 409)) {
      setTrackedTripId(null);
    }
    useGpsStore.getState().patch({ lastError: error instanceof Error ? error.message : 'Could not send your location' });
  } finally {
    flushing = false;
  }
}
