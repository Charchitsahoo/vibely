import { domAnimation, LazyMotion, MotionConfig } from 'framer-motion';
import { lazy, Suspense } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router';
import { RequireAuth } from './components/auth/RequireAuth';
import { PageLoader } from './components/layout/PageLoader';
import { ScrollToTop } from './components/layout/ScrollToTop';
import { AuthProvider } from './context/AuthProvider';
import { LandingPage } from './pages/LandingPage';

// The landing page is the usual first stop. Everything else loads when it is needed.
const AppLayout = lazy(async () => ({
  default: (await import('./components/layout/AppLayout')).AppLayout,
}));
const DashboardPage = lazy(async () => ({
  default: (await import('./pages/DashboardPage')).DashboardPage,
}));
const NotFoundPage = lazy(async () => ({
  default: (await import('./pages/NotFoundPage')).NotFoundPage,
}));
const PrivacyPage = lazy(async () => ({
  default: (await import('./pages/PrivacyPage')).PrivacyPage,
}));
const ProfilePage = lazy(async () => ({
  default: (await import('./pages/ProfilePage')).ProfilePage,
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
                  <Route element={<AppLayout />}>
                    <Route path="dashboard" element={<DashboardPage />} />
                    <Route path="profile" element={<ProfilePage />} />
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
