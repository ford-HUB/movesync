export const env = {
  apiUrl: (process.env.NEXT_PUBLIC_API_URL ?? "").replace(/\/+$/, ""),
  mapboxPublicKey: process.env.NEXT_PUBLIC_MAPBOX_PUBLIC_KEY?.trim() || undefined,
};
