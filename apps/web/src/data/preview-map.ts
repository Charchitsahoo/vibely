import { aisha, type DemoPerson, kabir, leo, maya, theo, zoe } from './demo-people';

export interface PreviewFriend extends DemoPerson {
  /** Position on the map artwork, in percent. */
  x: number;
  y: number;
  online: boolean;
  status: string;
  bio: string;
}

/** Made-up friends for the landing page demo. Positions refer to city-plan.svg. */
export const PREVIEW_FRIENDS: readonly PreviewFriend[] = [
  {
    ...maya,
    x: 37,
    y: 40,
    online: true,
    status: 'At the night market',
    bio: 'Will trade song recommendations for dumplings.',
  },
  {
    ...kabir,
    x: 57,
    y: 25,
    online: true,
    status: 'Studying, please distract me',
    bio: 'Three tabs of homework, forty tabs of everything else.',
  },
  {
    ...leo,
    x: 24,
    y: 57,
    online: true,
    status: 'Walking the long way home',
    bio: 'Knows every shortcut and never takes one.',
  },
  {
    ...zoe,
    x: 72,
    y: 51,
    online: true,
    status: 'New playlist, first listen',
    bio: 'If the headphones are on, wave bigger.',
  },
  {
    ...aisha,
    x: 50,
    y: 72,
    online: true,
    status: 'Sketching by the river',
    bio: 'Draws strangers, befriends most of them.',
  },
  {
    ...theo,
    x: 76,
    y: 21,
    online: false,
    status: 'Offline since this morning',
    bio: 'Probably asleep. Possibly baking.',
  },
];

export const YOU = { x: 48, y: 48 };

export const PLACE_NAMES = [
  { name: 'Lantern Park', x: 24.6, y: 45 },
  { name: 'Juniper Square', x: 68.4, y: 35 },
  { name: 'Southbank Green', x: 39, y: 89.5 },
  { name: 'Moonrise River', x: 57, y: 53 },
] as const;
