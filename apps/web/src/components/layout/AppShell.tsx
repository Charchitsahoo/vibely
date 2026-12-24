import { Suspense } from 'react';
import { Outlet } from 'react-router';
import { LocationProvider } from '../../context/LocationProvider';
import { RealtimeProvider } from '../../context/RealtimeProvider';
import { SocialProvider } from '../../context/SocialProvider';
import { useAccount } from '../../hooks/useAuth';
import { BottomNav } from './BottomNav';
import { PageLoader } from './PageLoader';
import { Sidebar } from './Sidebar';

/** Navigation around every page for people who are signed in. */
export function AppShell() {
  const { id } = useAccount();

  return (
    // A different account gets a connection of its own.
    <RealtimeProvider key={id}>
      <SocialProvider>
        <LocationProvider>
          <Sidebar className="max-lg:hidden" />
          <div className="lg:pl-(--spacing-sidebar)">
            <Suspense fallback={<PageLoader />}>
              <Outlet />
            </Suspense>
          </div>
          <BottomNav className="lg:hidden" />
        </LocationProvider>
      </SocialProvider>
    </RealtimeProvider>
  );
}
