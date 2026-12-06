import { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ShieldOff, X } from 'lucide-react';
import { ApiError } from './api/apiClient';
import { Navbar } from './components/Navbar';
import { StudentApplicationFlow } from './components/StudentFlow/StudentApplicationFlow';
import { TrackApplicationView } from './components/Tracking/TrackApplicationView';
import { CommitteeApplicationsListPage } from './components/Committee/CommitteeApplicationsListPage';
import { CommitteeApplicationDetailPage } from './components/Committee/CommitteeApplicationDetailPage';
import { CourseCatalogView } from './components/Catalog/CourseCatalogView';
import { LoginPage } from './components/Auth/LoginPage';
import { ProtectedRoute } from './components/Auth/ProtectedRoute';
import { AdminPanelPage } from './components/Admin/AdminPanelPage';
import { StudentFlowProvider } from './context/StudentFlowContext';
import { AuthProvider, useAuth } from './context/AuthContext';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      staleTime: 1000 * 60 * 2, // 2 minutes
      retry: (failureCount, error) => {
        if (
          error instanceof ApiError &&
          (error.status === 401 || error.status === 403 || error.status === 404)
        ) {
          return false;
        }
        return failureCount < 1;
      },
    },
  },
});

function MainLayout() {
  const { forbiddenAlert, clearForbiddenAlert } = useAuth();

  // Dark Mode State
  const [isDarkMode, setIsDarkMode] = useState<boolean>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('theme');
      if (saved) return saved === 'dark';
      return window.matchMedia('(prefers-color-scheme: dark)').matches;
    }
    return false;
  });

  useEffect(() => {
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
  }, [isDarkMode]);

  const toggleDarkMode = () => {
    setIsDarkMode((prev) => !prev);
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950 bg-[radial-gradient(ellipse_at_top,rgba(29,95,153,0.06),transparent_60%)] dark:bg-[radial-gradient(ellipse_at_top,rgba(59,130,182,0.12),transparent_55%)] text-slate-800 dark:text-slate-100 transition-colors duration-200">
      {/* Navigation Bar */}
      <Navbar
        isDarkMode={isDarkMode}
        onToggleDarkMode={toggleDarkMode}
      />

      {/* Main Container */}
      <main className="flex-1 w-full max-w-[88rem] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 flex flex-col">
        {/* Global 403 Forbidden Banner (logged-in user lacks required role — never logs out) */}
        {forbiddenAlert && (
          <div
            role="alert"
            className="mb-4 p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-rose-900 dark:text-rose-100 flex items-start justify-between gap-3 text-sm"
          >
            <div className="flex items-start gap-2.5">
              <ShieldOff className="w-5 h-5 text-rose-600 dark:text-rose-400 flex-shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold">Erişim Reddedildi (403)</p>
                <p className="text-rose-800 dark:text-rose-200 mt-0.5">{forbiddenAlert}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={clearForbiddenAlert}
              aria-label="Uyarıyı kapat"
              className="text-rose-500 hover:text-rose-800 dark:hover:text-rose-200 p-1 rounded-md flex-shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        <Routes>
          {/* Public student routes */}
          <Route path="/" element={<StudentApplicationFlow />} />
          <Route path="/basvuru" element={<Navigate to="/" replace />} />
          <Route path="/sorgula" element={<TrackApplicationView />} />
          <Route path="/sorgula/:trackingCode" element={<TrackApplicationView />} />
          <Route path="/katalog" element={<CourseCatalogView />} />

          {/* Authentication route */}
          <Route path="/giris" element={<LoginPage />} />
          <Route path="/login" element={<Navigate to="/giris" replace />} />

          {/* Staff routes (COMMITTEE or ADMIN) */}
          <Route
            path="/komisyon"
            element={
              <ProtectedRoute allowedRoles={['COMMITTEE', 'ADMIN']}>
                <CommitteeApplicationsListPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/komisyon/:trackingCode"
            element={
              <ProtectedRoute allowedRoles={['COMMITTEE', 'ADMIN']}>
                <CommitteeApplicationDetailPage />
              </ProtectedRoute>
            }
          />

          {/* Admin-only routes (ADMIN) */}
          <Route
            path="/admin"
            element={
              <ProtectedRoute allowedRoles={['ADMIN']}>
                <Navigate to="/admin/kullanicilar" replace />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/kullanicilar"
            element={
              <ProtectedRoute allowedRoles={['ADMIN']}>
                <AdminPanelPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/users"
            element={
              <ProtectedRoute allowedRoles={['ADMIN']}>
                <AdminPanelPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/sistem"
            element={
              <ProtectedRoute allowedRoles={['ADMIN']}>
                <AdminPanelPage />
              </ProtectedRoute>
            }
          />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </div>
  );
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <AuthProvider>
          <StudentFlowProvider>
            <MainLayout />
          </StudentFlowProvider>
        </AuthProvider>
      </BrowserRouter>
    </QueryClientProvider>
  );
}
