import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { PersonOnMap } from '../types/person.ts';
import { createLiveStore, getPresence, mergeSpots } from './live-store.ts';

function createPerson(id: string, latitude = 0, live = false): PersonOnMap {
  const location = { latitude, longitude: 0, updatedDaysAgo: 0, live };
  return { id, username: id, displayName: id, avatar: '', location };
}

const everyone = () => true;

test('nobody is known to be online or offline without a connection', () => {
  const store = createLiveStore();
  assert.equal(getPresence(store.getState(), 'leo'), undefined);
  store.addOnline(createPerson('leo'));
  assert.equal(getPresence(store.getState(), 'leo'), undefined);

  store.setOnline([createPerson('leo')], false);
  assert.equal(getPresence(store.getState(), 'leo'), 'online');
  assert.equal(getPresence(store.getState(), 'ada'), 'offline');

  store.forgetOnline();
  assert.equal(getPresence(store.getState(), 'leo'), undefined);
});

test('people outside a shortened list are not called offline', () => {
  const store = createLiveStore();
  store.setOnline([createPerson('leo')], true);
  assert.equal(getPresence(store.getState(), 'ada'), undefined);
});

test('online and live are different things', () => {
  const store = createLiveStore();
  store.setOnline([createPerson('leo')], false);
  store.setSpot(createPerson('leo', 1, true));
  assert.equal(getPresence(store.getState(), 'leo'), 'live');
  store.removeSpot('leo');
  assert.equal(getPresence(store.getState(), 'leo'), 'online');
  store.removeOnline('leo');
  assert.equal(getPresence(store.getState(), 'leo'), 'offline');
  // Someone's last spot does not make them online.
  store.setSpot(createPerson('ada'));
  assert.equal(getPresence(store.getState(), 'ada'), 'offline');
});

test('a loaded list follows newer changes, without duplicates', () => {
  const store = createLiveStore();
  const ada = createPerson('ada');
  const loaded = { people: [ada, createPerson('leo'), createPerson('mia')], loadedAt: 0 };
  store.setSpot(createPerson('leo', 5));
  store.setSpot(createPerson('leo', 6));
  store.setSpot(createPerson('new', 7));
  store.removeSpot('mia');

  const merged = mergeSpots(loaded, store.getState().spots, everyone);
  assert.deepEqual(
    merged.map(({ id, location }) => [id, location.latitude]),
    [
      ['ada', 0],
      ['leo', 6],
      ['new', 7],
    ],
  );
  assert.equal(merged[0], ada);
});

test('older changes and people outside the filters are left out', () => {
  const store = createLiveStore();
  store.setSpot(createPerson('leo', 5));
  const { spots } = store.getState();
  const people = [createPerson('leo', 9)];
  assert.equal(mergeSpots({ people, loadedAt: Infinity }, spots, everyone)[0], people[0]);
  assert.deepEqual(
    mergeSpots({ people, loadedAt: 0 }, spots, () => false),
    [],
  );
});
