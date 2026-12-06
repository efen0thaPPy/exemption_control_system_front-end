import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import {
  ApiError,
  subscribeToForbidden,
  subscribeToUnauthorized,
} from '../api/apiClient';
import {
  AUTH_TOKEN_STORAGE_KEY,
  clearStoredToken,
  getStoredToken,
  setStoredToken,
} from '../api/authStorage';
import { exemptionApi } from '../api/exemptionApi';
import type { LoginRequestDto, StaffRole, UserResponseDto } from '../types';

interface AuthContextValue {
  user: UserResponseDto | null;
  token: string | null;
  isInitializing: boolean;
  isAuthenticated: boolean;
  isAdmin: boolean;
  isStaff: boolean;
  hasRole: (...roles: StaffRole[]) => boolean;
  authNotice: string | null;
  clearAuthNotice: () => void;
  forbiddenAlert: string | null;
  clearForbiddenAlert: () => void;
  login: (credentials: LoginRequestDto) => Promise<UserResponseDto>;
  logout: () => void;
  refreshUser: () => Promise<UserResponseDto | null>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

const PROTECTED_QUERY_KEYS = [
  ['applications'],
  ['application'],
  ['application-detail'],
  ['admin-users'],
  ['exemption-reports'],
] as const;

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const queryClient = useQueryClient();

  const [token, setToken] = useState<string | null>(() => getStoredToken());
  const [user, setUser] = useState<UserResponseDto | null>(null);
  const [isInitializing, setIsInitializing] = useState<boolean>(() => Boolean(getStoredToken()));
  const [authNotice, setAuthNotice] = useState<string | null>(null);
  const [forbiddenState, setForbiddenState] = useState<{
    message: string;
    pathname: string;
  } | null>(null);

  const locationRef = useRef(location);
  useEffect(() => {
    locationRef.current = location;
  }, [location]);

  const clearProtectedCaches = useCallback(() => {
    for (const key of PROTECTED_QUERY_KEYS) {
      queryClient.removeQueries({ queryKey: [...key] });
    }
  }, [queryClient]);

  // Restore session on page refresh using GET /api/auth/me
  useEffect(() => {
    let active = true;
    const stored = getStoredToken();
    if (!stored) {
      return;
    }

    exemptionApi
      .getCurrentUser()
      .then((me) => {
        if (!active) return;
        setUser(me);
      })
      .catch((err: unknown) => {
        if (!active) return;
        if (err instanceof ApiError && err.status === 401) {
          clearStoredToken();
          setToken(null);
        }
        setUser(null);
        clearProtectedCaches();
      })
      .finally(() => {
        if (active) {
          setIsInitializing(false);
        }
      });

    return () => {
      active = false;
    };
  }, [clearProtectedCaches]);

  // Subscribe to global 401 and 403 interceptor events
  useEffect(() => {
    const unsubUnauthorized = subscribeToUnauthorized((event) => {
      clearStoredToken();
      setToken(null);
      setUser(null);
      setForbiddenState(null);
      clearProtectedCaches();

      if (!event.isAuthMe) {
        setAuthNotice(
          event.message || 'Oturumunuz sona erdi veya kimlik doğrulaması gerekli. Lütfen tekrar giriş yapın.'
        );
        const currentPath = locationRef.current.pathname;
        if (currentPath !== '/giris' && currentPath !== '/login') {
          navigate('/giris', {
            replace: true,
            state: { from: locationRef.current },
          });
        }
      }
    });

    const unsubForbidden = subscribeToForbidden((event) => {
      setForbiddenState({
        message: event.message || 'Bu işlem için gerekli yetkiye sahip değilsiniz.',
        pathname: locationRef.current.pathname,
      });
    });

    return () => {
      unsubUnauthorized();
      unsubForbidden();
    };
  }, [clearProtectedCaches, navigate]);

  // Keep auth state synchronized if token is cleared in another browser tab
  useEffect(() => {
    const handleStorage = (e: StorageEvent) => {
      if (e.key === AUTH_TOKEN_STORAGE_KEY && !e.newValue) {
        setToken(null);
        setUser(null);
        clearProtectedCaches();
      }
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, [clearProtectedCaches]);

  const login = useCallback(
    async (credentials: LoginRequestDto): Promise<UserResponseDto> => {
      const authResponse = await exemptionApi.login(credentials);
      setStoredToken(authResponse.token);
      setToken(authResponse.token);
      setAuthNotice(null);
      setForbiddenState(null);

      try {
        const currentUser = await exemptionApi.getCurrentUser();
        setUser(currentUser);
        clearProtectedCaches();
        return currentUser;
      } catch (err) {
        clearStoredToken();
        setToken(null);
        setUser(null);
        throw err;
      }
    },
    [clearProtectedCaches]
  );

  const logout = useCallback(() => {
    clearStoredToken();
    setToken(null);
    setUser(null);
    setAuthNotice(null);
    setForbiddenState(null);
    clearProtectedCaches();
    navigate('/giris', { replace: true });
  }, [clearProtectedCaches, navigate]);

  const refreshUser = useCallback(async (): Promise<UserResponseDto | null> => {
    const stored = getStoredToken();
    if (!stored) {
      setToken(null);
      setUser(null);
      return null;
    }
    const me = await exemptionApi.getCurrentUser();
    setToken(stored);
    setUser(me);
    return me;
  }, []);

  const hasRole = useCallback(
    (...roles: StaffRole[]) => {
      if (!user) return false;
      return roles.includes(user.role);
    },
    [user]
  );

  const forbiddenAlert =
    forbiddenState && forbiddenState.pathname === location.pathname
      ? forbiddenState.message
      : null;

  const isAuthenticated = Boolean(token && user);
  const isAdmin = user?.role === 'ADMIN';
  const isStaff = user?.role === 'ADMIN' || user?.role === 'COMMITTEE';

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isInitializing,
        isAuthenticated,
        isAdmin,
        isStaff,
        hasRole,
        authNotice,
        clearAuthNotice: () => setAuthNotice(null),
        forbiddenAlert,
        clearForbiddenAlert: () => setForbiddenState(null),
        login,
        logout,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
