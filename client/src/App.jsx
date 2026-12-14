import { Suspense, lazy } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { LanguageProvider, useLanguage } from './context/LanguageContext';
import Navbar from './components/Navbar';
import ProtectedRoute from './components/ProtectedRoute';
import ErrorBoundary from './components/ErrorBoundary';
import OfflineBanner from './components/OfflineBanner';

const MarketplacePage = lazy(() => import('./pages/MarketplacePage'));
const PriceBoardPage = lazy(() => import('./pages/PriceBoardPage'));
const TrendPage = lazy(() => import('./pages/TrendPage'));
const LoginPage = lazy(() => import('./pages/LoginPage'));
const RegisterPage = lazy(() => import('./pages/RegisterPage'));
const DashboardPage = lazy(() => import('./pages/DashboardPage'));
const CropDetailPage = lazy(() => import('./pages/CropDetailPage'));
const NotFoundPage = lazy(() => import('./pages/NotFoundPage'));

function MarketplaceLoadingFallback() {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 sm:py-8 space-y-4 sm:space-y-6 animate-pulse">
      <div className="h-36 sm:h-52 glass-card rounded-3xl" />
      <div className="h-12 glass-card rounded-2xl" />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="h-64 glass-card rounded-3xl" />
        ))}
      </div>
    </div>
  );
}

function TrendsLoadingFallback() {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6 animate-pulse">
      <div className="h-36 glass-card rounded-3xl" />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="h-28 glass-card rounded-3xl" />
        ))}
      </div>
      <div className="h-80 glass-card rounded-3xl" />
    </div>
  );
}

function PageLoadingFallback() {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6 animate-pulse">
      <div className="h-32 glass-card rounded-3xl" />
      <div className="h-72 glass-card rounded-3xl" />
    </div>
  );
}

function AuthLoadingFallback() {
  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-8">
      <div className="w-full max-w-md h-96 glass-card rounded-3xl animate-pulse" />
    </div>
  );
}

export function AppRoutes() {
  return (
    <Routes>
      <Route
        path="/"
        element={
          <Suspense fallback={<MarketplaceLoadingFallback />}>
            <MarketplacePage />
          </Suspense>
        }
      />
      <Route
        path="/crop/:id"
        element={
          <Suspense fallback={<PageLoadingFallback />}>
            <CropDetailPage />
          </Suspense>
        }
      />
      <Route
        path="/prices"
        element={
          <Suspense fallback={<PageLoadingFallback />}>
            <PriceBoardPage />
          </Suspense>
        }
      />
      <Route
        path="/trends"
        element={
          <Suspense fallback={<TrendsLoadingFallback />}>
            <TrendPage />
          </Suspense>
        }
      />
      <Route path="/forecast" element={<Navigate to="/trends" replace />} />
      <Route
        path="/login"
        element={
          <Suspense fallback={<AuthLoadingFallback />}>
            <LoginPage />
          </Suspense>
        }
      />
      <Route
        path="/register"
        element={
          <Suspense fallback={<AuthLoadingFallback />}>
            <RegisterPage />
          </Suspense>
        }
      />
      <Route
        path="/dashboard"
        element={
          <ProtectedRoute>
            <Suspense fallback={<PageLoadingFallback />}>
              <DashboardPage />
            </Suspense>
          </ProtectedRoute>
        }
      />
      <Route
        path="*"
        element={
          <Suspense fallback={<PageLoadingFallback />}>
            <NotFoundPage />
          </Suspense>
        }
      />
    </Routes>
  );
}

function AppShell() {
  const { pathname } = useLocation();
  const isAuthPage = pathname === '/login' || pathname === '/register';
  const { t } = useLanguage();

  return (
    <div className="relative min-h-screen flex flex-col text-[#111827]">
      {/* Static colour field + hills: one layer, no blur filter, lowest z-index */}
      <div
        aria-hidden="true"
        className="lg-backdrop fixed inset-0 -z-10 overflow-hidden pointer-events-none"
      >
        <div className="lg-hills" />
      </div>

      {!isAuthPage && <Navbar />}

      <main className={isAuthPage ? 'flex-1' : 'flex-1 pt-20 sm:pt-24'}>
        <OfflineBanner />
        <AppRoutes />
      </main>

      {!isAuthPage && (
        <footer className="mt-14 pb-6 px-4 sm:px-6 lg:px-8">
          <div className="max-w-7xl mx-auto glass-card rounded-2xl px-5 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#4B5563]">
            <div className="flex items-center gap-2">
              <span className="font-semibold text-[#111827]">{t('brandName')}</span>
              <span className="text-black/20">•</span>
              <span>{t('brandSubtitle')}</span>
            </div>
            <span>{t('footerTagline')}</span>
          </div>
        </footer>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <LanguageProvider>
          <ToastProvider>
            <AuthProvider>
              <ErrorBoundary>
                <AppShell />
              </ErrorBoundary>
            </AuthProvider>
          </ToastProvider>
        </LanguageProvider>
      </BrowserRouter>
    </ErrorBoundary>
  );
}
