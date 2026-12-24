/** Turns "3 days ago" into words, for the last update of a spot. */
export function formatDaysAgo(days: number): string {
  if (days < 1) return 'today';
  if (days === 1) return 'yesterday';
  if (days < 60) return `${days} days ago`;
  return `${Math.floor(days / 30)} months ago`;
}

export function getDaysSince(date: string): number {
  return Math.max(0, Math.floor((Date.now() - Date.parse(date)) / (24 * 60 * 60 * 1000)));
}

export function countPeople(count: number): string {
  return count === 1 ? '1 person' : `${count} people`;
}
