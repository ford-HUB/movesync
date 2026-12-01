import type { BufferGeometry } from 'three';
import { PLYLoader } from 'three/examples/jsm/loaders/PLYLoader.js';

import type { VehicleType } from '@/types/transit';

export const VEHICLE_LENGTH_M: Record<VehicleType, number> = {
  jeepney: 7,
  bus: 11.1,
  uv_express: 5.5,
};

export type VehicleModelGeometry = {
  geometry: BufferGeometry;
  hasColors: boolean;
  lengthM: number;
  widthM: number;
};

export function toVehicleGeometry(bytes: ArrayBuffer, type: VehicleType): VehicleModelGeometry {
  const geometry = new PLYLoader().parse(bytes);
  geometry.computeBoundingBox();
  let box = geometry.boundingBox!;
  if (box.max.x - box.min.x > box.max.z - box.min.z) {
    geometry.rotateY(Math.PI / 2);
    geometry.computeBoundingBox();
    box = geometry.boundingBox!;
  }
  const length = box.max.z - box.min.z || 1;
  const scale = VEHICLE_LENGTH_M[type] / length;
  geometry.translate(-(box.min.x + box.max.x) / 2, -box.min.y, -(box.min.z + box.max.z) / 2);
  geometry.scale(scale, scale, scale);
  if (!geometry.getAttribute('normal')) geometry.computeVertexNormals();
  return {
    geometry,
    hasColors: Boolean(geometry.getAttribute('color')),
    lengthM: VEHICLE_LENGTH_M[type],
    widthM: (box.max.x - box.min.x) * scale,
  };
}
