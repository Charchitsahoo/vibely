import { domAnimation, LazyMotion, MotionConfig } from 'framer-motion';
import { lazy, Suspense } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router';
import { RequireAuth } from './components/auth/RequireAuth';
import { PageLoader } from './components/layout/PageLoader';
import { ScrollToTop } from './components/layout/ScrollToTop';
import { ErrorBoundary } from './components/layout/ErrorBoundary';
import { AuthProvider } from './context/AuthProvider';

const loadLanding = () => import('./pages/LandingPage');
const loadShell = () => import('./components/layout/AppShell');
const loadMap = () => import('./pages/MapPage');

/** Fetches the first page along with the session check instead of after it. */
function preloadFirstPage(path: string): void {
  const loaders =
    path === '/' ? [loadLanding] : /^\/(dashboard|explore)/.test(path) ? [loadShell, loadMap] : [];
  // A failure is reported when the page is actually needed.
  for (const load of loaders) load().catch(() => undefined);
}
preloadFirstPage(window.location.pathname);

const LandingPage = lazy(async () => ({ default: (await loadLanding()).LandingPage }));
const AppShell = lazy(async () => ({ default: (await loadShell()).AppShell }));
const MapPage = lazy(async () => ({ default: (await loadMap()).MapPage }));
const FriendsPage = lazy(async () => ({
  default: (await import('./pages/FriendsPage')).FriendsPage,
}));
const MessagesPage = lazy(async () => ({
  default: (await import('./pages/MessagesPage')).MessagesPage,
}));
const NotificationsPage = lazy(async () => ({
  default: (await import('./pages/NotificationsPage')).NotificationsPage,
}));
const NotFoundPage = lazy(async () => ({
  default: (await import('./pages/NotFoundPage')).NotFoundPage,
}));
const PageFrame = lazy(async () => ({
  default: (await import('./components/layout/PageFrame')).PageFrame,
}));
const PrivacyPage = lazy(async () => ({
  default: (await import('./pages/PrivacyPage')).PrivacyPage,
}));
const ProfilePage = lazy(async () => ({
  default: (await import('./pages/ProfilePage')).ProfilePage,
}));
const SettingsPage = lazy(async () => ({
  default: (await import('./pages/SettingsPage')).SettingsPage,
}));
const SignInPage = lazy(async () => ({
  default: (await import('./pages/SignInPage')).SignInPage,
}));
const TermsPage = lazy(async () => ({ default: (await import('./pages/TermsPage')).TermsPage }));

export function App() {
  return (
    <LazyMotion features={domAnimation} strict>
      <MotionConfig reducedMotion="user">
        <ErrorBoundary>
          <BrowserRouter>
            <ScrollToTop />
            <AuthProvider>
              <Suspense fallback={<PageLoader />}>
                <Routes>
                  <Route index element={<LandingPage />} />
                  <Route path="sign-in" element={<SignInPage />} />
                  <Route path="privacy" element={<PrivacyPage />} />
                  <Route path="terms" element={<TermsPage />} />
                  <Route element={<RequireAuth />}>
                    <Route element={<AppShell />}>
                      {/* Both show the same map, which stays open when moving between them. */}
                      <Route element={<MapPage />}>
                        <Route path="dashboard" element={null} />
                        <Route path="explore" element={null} />
                      </Route>
                      <Route path="messages/:id?" element={<MessagesPage />} />
                      <Route element={<PageFrame />}>
                        <Route path="friends" element={<FriendsPage />} />
                        <Route path="notifications" element={<NotificationsPage />} />
                        <Route path="profile" element={<ProfilePage />} />
                        <Route path="settings" element={<SettingsPage />} />
                      </Route>
                    </Route>
                  </Route>
                  <Route path="*" element={<NotFoundPage />} />
                </Routes>
              </Suspense>
            </AuthProvider>
          </BrowserRouter>
        </ErrorBoundary>
      </MotionConfig>
    </LazyMotion>
  );
}
