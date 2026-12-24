/** Turns "3 days ago" into words, for the last update of a spot. */
export function formatDaysAgo(days: number): string {
  if (days < 1) return 'today';
  if (days === 1) return 'yesterday';
  if (days < 60) return `${days} days ago`;
  return `${Math.floor(days / 30)} months ago`;
}

const TIME = new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' });
const DAY = new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'short' });

export function formatTime(date: string): string {
  return TIME.format(new Date(date));
}

/** "Today", "Yesterday" or the date, by the calendar of the device. */
export function formatDay(date: string): string {
  const day = new Date(date).toDateString();
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  if (day === new Date().toDateString()) return 'Today';
  if (day === yesterday.toDateString()) return 'Yesterday';
  return DAY.format(new Date(date));
}

/** The time for today, otherwise only the day. */
export function formatMoment(date: string): string {
  const day = formatDay(date);
  return day === 'Today' ? formatTime(date) : day;
}

export function getDaysSince(date: string): number {
  return Math.max(0, Math.floor((Date.now() - Date.parse(date)) / (24 * 60 * 60 * 1000)));
}

export function countPeople(count: number): string {
  return count === 1 ? '1 person' : `${count} people`;
}
