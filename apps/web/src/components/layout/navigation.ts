import type { IconName } from '../ui/Icon';

export interface NavigationItem {
  label: string;
  icon: IconName;
  /** Left out for features that do not exist yet. */
  to?: string;
}

export const HOME = { to: '/dashboard', label: 'Home', icon: 'home' } as const;
export const EXPLORE = { to: '/explore', label: 'Explore Map', icon: 'compass' } as const;
export const SETTINGS = { to: '/settings', label: 'Settings', icon: 'settings' } as const;
export const PROFILE = { to: '/profile', label: 'Profile', icon: 'user' } as const;

export const SIDEBAR_ITEMS: readonly NavigationItem[] = [
  HOME,
  EXPLORE,
  { label: 'Friends', icon: 'users' },
  { label: 'Messages', icon: 'chat' },
  { label: 'Notifications', icon: 'bell' },
  SETTINGS,
];

export const BOTTOM_ITEMS = [HOME, EXPLORE, SETTINGS, PROFILE];
