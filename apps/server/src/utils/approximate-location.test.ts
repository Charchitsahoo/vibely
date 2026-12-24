import assert from 'node:assert/strict';
import { test } from 'node:test';
import { getDistanceKm } from '../testing/distance.ts';
import { toApproximateSpot } from './approximate-location.ts';

const PERSON = '694b1f0c8e2a4d5f9c3b7a10';

test('the spot is nearby, but not exact, anywhere in the world', () => {
  let total = 0;
  let count = 0;
  for (let latitude = -90; latitude <= 90; latitude += 1.8) {
    for (let longitude = -180; longitude <= 180; longitude += 3.7) {
      const position = { latitude, longitude };
      const spot = toApproximateSpot(PERSON, position);
      const distance = getDistanceKm(position, spot);

      assert.ok(distance <= 2, `${distance} km away at ${latitude}, ${longitude}`);
      assert.ok(Math.abs(spot.latitude) <= 90 && Math.abs(spot.longitude) <= 180);
      total += distance;
      count += 1;
    }
  }
  assert.ok(total / count > 0.5, `only ${total / count} km away on average`);
});

test('repeated updates from one place cannot be averaged into the real position', () => {
  const spots = new Set<string>();
  for (let update = 0; update < 200; update += 1) {
    // Positions reported by phones and laptops always wander a little.
    const wander = () => (Math.random() - 0.5) / 5000;
    const position = { latitude: 41.3901 + wander(), longitude: 2.1701 + wander() };
    spots.add(JSON.stringify(toApproximateSpot(PERSON, position)));
  }
  assert.equal(spots.size, 1);
});

test('people in the same place get different spots', () => {
  const position = { latitude: 41.39, longitude: 2.17 };
  const spots = Array.from({ length: 50 }, (_, index) =>
    JSON.stringify(toApproximateSpot(`person-${index}`, position)),
  );
  assert.equal(new Set(spots).size, 50);
});

test('both sides of the date line lead to a spot next to it', () => {
  for (const longitude of [180, -180, 179.9999, -179.9999]) {
    const spot = toApproximateSpot(PERSON, { latitude: -16.8, longitude });
    assert.ok(Math.abs(spot.longitude) > 179.98);
  }
});
