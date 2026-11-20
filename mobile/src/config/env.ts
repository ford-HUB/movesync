import { z } from 'zod';

// Expo only inlines literal `process.env.EXPO_PUBLIC_X` reads, and these values ship in the
// app bundle, so never put secrets here.
const raw = {
  appEnv: process.env.EXPO_PUBLIC_APP_ENV,
  developmentOrigin: process.env.EXPO_PUBLIC_DEVELOPMENT_ORIGIN,
  productionOrigin: process.env.EXPO_PUBLIC_PRODUCTION_ORIGIN,
  mapboxPublicKey: process.env.EXPO_PUBLIC_MAPBOX_PUBLIC_KEY,
};

const optional = <T extends z.ZodType>(schema: T) =>
  z.preprocess((v) => (typeof v === 'string' && v.trim() !== '' ? v.trim() : undefined), schema.optional());

const appEnvSchema = z.enum(['development', 'production']).catch('development');
const originSchema = optional(z.url()).catch(undefined);
const mapboxKeySchema = optional(z.string().startsWith('pk.')).catch(undefined);

const appEnv = appEnvSchema.parse(raw.appEnv?.trim());

export const env = {
  appEnv,
  apiOrigin: originSchema.parse(appEnv === 'production' ? raw.productionOrigin : raw.developmentOrigin),
  mapboxPublicKey: mapboxKeySchema.parse(raw.mapboxPublicKey),
} as const;
