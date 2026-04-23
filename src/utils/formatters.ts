/**
 * Format a Unix timestamp to HH:MM:SS
 */
export function formatTime(ts: number): string {
  const date = new Date(ts * 1000);
  return date.toLocaleTimeString('en-US', {
    hour12: false,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

/**
 * Format a Unix timestamp to HH:MM (for chart labels)
 */
export function formatTimeShort(ts: number): string {
  const date = new Date(ts * 1000);
  return date.toLocaleTimeString('en-US', {
    hour12: false,
    hour: '2-digit',
    minute: '2-digit',
  });
}

/**
 * Format a duration in seconds to "Xm Ys"
 */
export function formatDuration(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  const secs = seconds % 60;
  if (minutes === 0) return `${secs}s`;
  return `${minutes}m ${secs}s`;
}

/**
 * Safely format a numeric value, returning '--' for null/undefined/NaN
 */
export function safeValue(
  value: number | null | undefined,
  decimals: number = 0,
  suffix: string = ''
): string {
  if (value === null || value === undefined || isNaN(value)) {
    return '--';
  }
  return `${Number(value).toFixed(decimals)}${suffix}`;
}

/**
 * Get the destination state from an event string like "GREEN→YELLOW"
 */
export function getDestinationState(event: string): string {
  const parts = event.split('→');
  return parts.length > 1 ? parts[1].trim() : 'GREEN';
}
