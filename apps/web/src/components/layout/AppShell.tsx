import { Suspense } from 'react';
import { Outlet } from 'react-router';
import { LocationProvider } from '../../context/LocationProvider';
import { BottomNav } from './BottomNav';
import { PageLoader } from './PageLoader';
import { Sidebar } from './Sidebar';

/** Navigation around every page for people who are signed in. */
export function AppShell() {
  return (
    <LocationProvider>
      <Sidebar className="max-lg:hidden" />
      <div className="lg:pl-(--spacing-sidebar)">
        <Suspense fallback={<PageLoader />}>
          <Outlet />
        </Suspense>
      </div>
      <BottomNav className="lg:hidden" />
    </LocationProvider>
  );
}
