import type { IconName } from '../ui/Icon';

export interface NavigationItem {
  label: string;
  icon: IconName;
  to: string;
  /** Which number to show next to it. */
  badge?: 'requests' | 'messages' | 'notifications';
}

export const HOME = { to: '/dashboard', label: 'Home', icon: 'home' } as const;
export const EXPLORE = { to: '/explore', label: 'Explore Map', icon: 'compass' } as const;
export const FRIENDS = {
  to: '/friends',
  label: 'Friends',
  icon: 'users',
  badge: 'requests',
} as const;
export const MESSAGES = {
  to: '/messages',
  label: 'Messages',
  icon: 'chat',
  badge: 'messages',
} as const;
export const NOTIFICATIONS = {
  to: '/notifications',
  label: 'Notifications',
  icon: 'bell',
  badge: 'notifications',
} as const;
export const SETTINGS = { to: '/settings', label: 'Settings', icon: 'settings' } as const;
export const PROFILE = { to: '/profile', label: 'Profile', icon: 'user' } as const;

export const SIDEBAR_ITEMS: readonly NavigationItem[] = [
  HOME,
  EXPLORE,
  FRIENDS,
  MESSAGES,
  NOTIFICATIONS,
  SETTINGS,
];

export const BOTTOM_ITEMS: readonly NavigationItem[] = [HOME, EXPLORE, FRIENDS, MESSAGES, PROFILE];
