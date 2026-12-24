import type { Account, Visibility } from '../types/account';
import type { Coordinates } from '../types/person';
import { callApi } from './api';

async function changeAccount(
  method: 'PUT' | 'PATCH' | 'DELETE',
  path: string,
  body?: unknown,
): Promise<Account> {
  const { user } = await callApi<{ user: Account }>(path, { method, body });
  return user;
}

export function updateSharing(changes: { enabled?: boolean; visibility?: Visibility }) {
  return changeAccount('PATCH', '/users/location-sharing', changes);
}

/** Three decimals are about 100 metres. Nothing more exact ever leaves the device. */
export function roundPosition({ latitude, longitude }: Coordinates): Coordinates {
  const round = (degrees: number) => Math.round(degrees * 1000) / 1000;
  return { latitude: round(latitude), longitude: round(longitude) };
}

/** The API only keeps a spot near the position, and only while sharing is on. */
export function saveLocation(position: Coordinates) {
  return changeAccount('PUT', '/users/location', roundPosition(position));
}

/** Erases the stored spot and turns sharing off. */
export function removeLocation() {
  return changeAccount('DELETE', '/users/location');
}
