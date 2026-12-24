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

/** The API only keeps a spot near the position, and only while sharing is on. */
export function saveLocation({ latitude, longitude }: Coordinates) {
  // Three decimals are about 100 metres. Nothing more exact ever leaves the device.
  const round = (degrees: number) => Math.round(degrees * 1000) / 1000;
  const position = { latitude: round(latitude), longitude: round(longitude) };
  return changeAccount('PUT', '/users/location', position);
}

/** Erases the stored spot and turns sharing off. */
export function removeLocation() {
  return changeAccount('DELETE', '/users/location');
}
