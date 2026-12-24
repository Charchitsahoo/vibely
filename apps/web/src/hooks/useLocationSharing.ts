import { use } from 'react';
import { LocationContext } from '../context/location-context';

/** The signed-in person's own location settings. */
export function useLocationSharing() {
  const location = use(LocationContext);
  if (!location) throw new Error('useLocationSharing needs a LocationProvider above it');
  return location;
}
