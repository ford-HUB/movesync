export const CLOCK_ORIGIN_MS = Date.now();

export const liveSecondsNow = () => (Date.now() - CLOCK_ORIGIN_MS) / 1000;
