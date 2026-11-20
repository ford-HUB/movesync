import type { TransitRoute, Vehicle } from '@/types/transit';

/** Route stops with the vehicle's ETA per upcoming stop ("ETA 4 min" … "End"). */
export function stopTimelineItems(route: TransitRoute, vehicle: Vehicle) {
  return route.stops.map((stop, i) => {
    const ahead = i - vehicle.currentStopIndex;
    const isLast = i === route.stops.length - 1;
    const eta = ahead > 0 ? vehicle.stopEtasMin[ahead - 1] : undefined;
    return {
      id: stop.id,
      name: stop.name,
      meta: isLast ? 'End' : eta !== undefined ? `ETA ${eta} min` : undefined,
    };
  });
}
