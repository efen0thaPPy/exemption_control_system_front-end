import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import type { StaffRole } from '../../types';
import { AccessDeniedView } from './AccessDeniedView';

interface ProtectedRouteProps {
  allowedRoles?: StaffRole[];
  children: React.ReactNode;
}

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({
  allowedRoles,
  children,
}) => {
  const { isInitializing, isAuthenticated, user } = useAuth();
  const location = useLocation();

  if (isInitializing) {
    return (
      <div className="py-20 text-center text-slate-500 dark:text-slate-400">
        <div className="w-7 h-7 border-2 border-brand-600 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
        <p className="text-sm font-medium">Oturum doğrulanıyor...</p>
      </div>
    );
  }

  if (!isAuthenticated || !user) {
    return <Navigate to="/giris" state={{ from: location }} replace />;
  }

  if (allowedRoles && allowedRoles.length > 0 && !allowedRoles.includes(user.role)) {
    return (
      <AccessDeniedView
        message="Bu alana erişim yalnızca yetkili roller için açıktır. Hesabınızla bu sayfayı görüntüleme izniniz bulunmamaktadır."
      />
    );
  }

  return <>{children}</>;
};
