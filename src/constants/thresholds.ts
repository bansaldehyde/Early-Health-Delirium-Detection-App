// Stability score thresholds
// GREEN >= 70, YELLOW 50-69, RED < 50
export const THRESHOLDS = {
  GREEN_MIN: 70,
  YELLOW_MIN: 50,
  RED_MAX: 49,
};

export const SENSOR_TIMEOUT_SECONDS = 90;

export const POLLING_INTERVALS = [15, 30, 60] as const;
export const DEFAULT_POLLING_INTERVAL = 30;

export const MAX_CONSECUTIVE_FAILURES = 3;
export const EVENTS_FETCH_INTERVAL = 5; // fetch events every 5th tick
