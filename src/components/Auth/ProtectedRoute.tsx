import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import type { StaffRole } from '../../types';
import { LoadingBlock } from '../ui/Spinner';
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
    return <LoadingBlock label="Oturum doğrulanıyor..." />;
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
