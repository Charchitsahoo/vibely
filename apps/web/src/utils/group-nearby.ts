export interface Point {
  x: number;
  y: number;
}

/**
 * Puts items whose markers would cover each other into one group. The first item of each
 * group marks its place, so two groups are never closer together than the distance.
 */
export function groupNearby<T>(
  items: readonly T[],
  getPoint: (item: T) => Point,
  distance: number,
): Array<[T, ...T[]]> {
  const groups: Array<{ point: Point; members: [T, ...T[]] }> = [];
  for (const item of items) {
    const point = getPoint(item);
    const group = groups.find(
      (candidate) =>
        Math.hypot(candidate.point.x - point.x, candidate.point.y - point.y) < distance,
    );
    if (group) group.members.push(item);
    else groups.push({ point, members: [item] });
  }
  return groups.map((group) => group.members);
}
