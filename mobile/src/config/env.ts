import Constants from 'expo-constants';
import { Platform } from 'react-native';
import { z } from 'zod';

// Expo only inlines literal `process.env.EXPO_PUBLIC_X` reads, and these values ship in the
// app bundle, so never put secrets here.
const raw = {
  appEnv: process.env.EXPO_PUBLIC_APP_ENV,
  developmentOrigin: process.env.EXPO_PUBLIC_DEVELOPMENT_ORIGIN,
  productionOrigin: process.env.EXPO_PUBLIC_PRODUCTION_ORIGIN,
  mapboxPublicKey: process.env.EXPO_PUBLIC_MAPBOX_PUBLIC_KEY,
  clerkPublishableKey: process.env.EXPO_PUBLIC_CLERK_PUBLISHABLE_KEY,
};

const optional = <T extends z.ZodType>(schema: T) =>
  z.preprocess((v) => (typeof v === 'string' && v.trim() !== '' ? v.trim() : undefined), schema.optional());

const appEnvSchema = z.enum(['development', 'production']).catch('development');
const originSchema = optional(z.url()).catch(undefined);
const mapboxKeySchema = optional(z.string().startsWith('pk.')).catch(undefined);
const clerkKeySchema = optional(z.string().regex(/^pk_(test|live)_/)).catch(undefined);

const appEnv = appEnvSchema.parse(raw.appEnv?.trim());

const LOOPBACK_HOSTS = new Set(['localhost', '127.0.0.1']);
const IPV4 = /^\d{1,3}(\.\d{1,3}){3}$/;

function reachableFromDevice(origin: string | undefined) {
  if (!origin || Platform.OS === 'web') return origin;
  const devHost = Constants.expoConfig?.hostUri?.split(':')[0];
  if (!devHost || !IPV4.test(devHost)) return origin;
  const url = new URL(origin);
  if (!LOOPBACK_HOSTS.has(url.hostname)) return origin;
  url.hostname = devHost;
  return url.toString().replace(/\/$/, '');
}

export const env = {
  appEnv,
  apiOrigin: reachableFromDevice(originSchema.parse(appEnv === 'production' ? raw.productionOrigin : raw.developmentOrigin)),
  mapboxPublicKey: mapboxKeySchema.parse(raw.mapboxPublicKey),
  clerkPublishableKey: clerkKeySchema.parse(raw.clerkPublishableKey),
} as const;
