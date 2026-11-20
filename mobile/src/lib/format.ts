/** "Nov 18, 2026" */
export function formatDate(date: Date | string) {
  const d = typeof date === 'string' ? new Date(`${date}T00:00:00`) : date;
  return d.toLocaleDateString('en-PH', { month: 'short', day: 'numeric', year: 'numeric' });
}

/** "1 hr 24 min" */
export function formatDuration(totalMin: number) {
  const min = Math.max(1, Math.round(totalMin));
  const h = Math.floor(min / 60);
  const m = min % 60;
  if (!h) return `${m} min`;
  return m ? `${h} hr ${m} min` : `${h} hr`;
}

/** "3:42 PM", `minutesFromNow` after the current time. */
export function formatClockTime(minutesFromNow = 0) {
  const d = new Date(Date.now() + minutesFromNow * 60_000);
  return d.toLocaleTimeString('en-PH', { hour: 'numeric', minute: '2-digit' });
}

/** "350 m" under 1 km, else "1.4 km". */
export function formatDistance(km: number) {
  return km < 1 ? `${Math.max(10, Math.round((km * 1000) / 10) * 10)} m` : `${km.toFixed(1)} km`;
}

/** "₱13" or "₱13–₱26". */
export function formatPeso(min: number, max = min) {
  return min === max ? `₱${min}` : `₱${min}–₱${max}`;
}
