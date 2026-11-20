export { Canvas, useFrame, useLoader, useThree } from '@react-three/fiber';

/** Metro web resolves `require('*.glb')` to a URL string or an asset object with `uri`. */
export function modelUrl(asset: unknown): string {
  if (typeof asset === 'string') return asset;
  if (asset && typeof asset === 'object') {
    const a = asset as { uri?: string; default?: unknown };
    if (a.uri) return a.uri;
    if (a.default !== undefined) return modelUrl(a.default);
  }
  return String(asset);
}

export function adaptGLContext(_gl: WebGLRenderingContext) {}
