import { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ShieldOff } from 'lucide-react';
import { ApiError } from './api/apiClient';
import { Navbar } from './components/Navbar';
import { Notice } from './components/ui/Notice';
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
    <div className="min-h-screen lg:flex">
      <Navbar
        isDarkMode={isDarkMode}
        onToggleDarkMode={toggleDarkMode}
      />

      <main className="mx-auto flex w-full min-w-0 max-w-[84rem] flex-1 flex-col px-4 pb-28 pt-6 sm:px-8 lg:px-12 lg:pb-12 lg:pt-10">
        {/* Yetkisi yetmeyen oturum için genel 403 uyarısı (oturumu kapatmaz) */}
        {forbiddenAlert && (
          <Notice
            tone="bad"
            icon={<ShieldOff className="h-5 w-5" />}
            title="Erişim Reddedildi (403)"
            onClose={clearForbiddenAlert}
            className="mb-6"
          >
            <p>{forbiddenAlert}</p>
          </Notice>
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
