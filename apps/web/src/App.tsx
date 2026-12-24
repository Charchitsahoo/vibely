import { domAnimation, LazyMotion, MotionConfig } from 'framer-motion';
import { lazy, Suspense } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router';
import { RequireAuth } from './components/auth/RequireAuth';
import { PageLoader } from './components/layout/PageLoader';
import { ScrollToTop } from './components/layout/ScrollToTop';
import { AuthProvider } from './context/AuthProvider';
import { LandingPage } from './pages/LandingPage';

// The landing page is the usual first stop. Everything else loads when it is needed.
const AppShell = lazy(async () => ({
  default: (await import('./components/layout/AppShell')).AppShell,
}));
const MapPage = lazy(async () => ({ default: (await import('./pages/MapPage')).MapPage }));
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
      </MotionConfig>
    </LazyMotion>
  );
}
