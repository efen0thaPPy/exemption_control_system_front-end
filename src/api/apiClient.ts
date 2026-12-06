import axios from 'axios';
import type { AxiosError, InternalAxiosRequestConfig } from 'axios';
import type { ApiErrorPayload } from '../types';
import { clearStoredToken, getStoredToken } from './authStorage';

export const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || (import.meta.env.DEV ? '' : 'http://localhost:8081');

export class ApiError extends Error {
  status?: number;
  error?: string;
  path?: string;
  timestamp?: string;

  constructor(
    message: string,
    details?: {
      status?: number;
      error?: string;
      path?: string;
      timestamp?: string;
    }
  ) {
    super(message);
    this.name = 'ApiError';
    this.status = details?.status;
    this.error = details?.error;
    this.path = details?.path;
    this.timestamp = details?.timestamp;
  }
}

export interface UnauthorizedEvent {
  message: string;
  path?: string;
  isAuthMe: boolean;
}

export interface ForbiddenEvent {
  message: string;
  path?: string;
}

type UnauthorizedListener = (event: UnauthorizedEvent) => void;
type ForbiddenListener = (event: ForbiddenEvent) => void;

const unauthorizedListeners = new Set<UnauthorizedListener>();
const forbiddenListeners = new Set<ForbiddenListener>();

export function subscribeToUnauthorized(listener: UnauthorizedListener): () => void {
  unauthorizedListeners.add(listener);
  return () => {
    unauthorizedListeners.delete(listener);
  };
}

export function subscribeToForbidden(listener: ForbiddenListener): () => void {
  forbiddenListeners.add(listener);
  return () => {
    forbiddenListeners.delete(listener);
  };
}

function emitUnauthorized(event: UnauthorizedEvent): void {
  unauthorizedListeners.forEach((listener) => {
    try {
      listener(event);
    } catch {
      // ignore listener errors
    }
  });
}

function emitForbidden(event: ForbiddenEvent): void {
  forbiddenListeners.forEach((listener) => {
    try {
      listener(event);
    } catch {
      // ignore listener errors
    }
  });
}

function isLoginEndpoint(url?: string): boolean {
  if (!url) return false;
  return /\/api\/auth\/login(?:$|\?)/.test(url);
}

function isAuthMeEndpoint(url?: string): boolean {
  if (!url) return false;
  return /\/api\/auth\/me(?:$|\?)/.test(url);
}

async function parseErrorData(raw: unknown): Promise<ApiErrorPayload | string | null> {
  if (!raw) return null;
  if (raw instanceof Blob) {
    try {
      const text = await raw.text();
      if (!text) return null;
      try {
        return JSON.parse(text) as ApiErrorPayload;
      } catch {
        return text;
      }
    } catch {
      return null;
    }
  }
  if (typeof raw === 'string') {
    try {
      return JSON.parse(raw) as ApiErrorPayload;
    } catch {
      return raw;
    }
  }
  if (typeof raw === 'object') {
    return raw as ApiErrorPayload;
  }
  return null;
}

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    Accept: 'application/json',
  },
});

apiClient.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const token = getStoredToken();
  if (token && !isLoginEndpoint(config.url)) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const status = error.response?.status;
    const requestUrl = error.config?.url;
    const parsedData = await parseErrorData(error.response?.data);

    let errorMsg = 'Beklenmeyen bir hata oluştu.';
    let errorLabel: string | undefined;
    let errorPath: string | undefined;
    let errorTimestamp: string | undefined;

    if (typeof parsedData === 'string' && parsedData.trim()) {
      errorMsg = parsedData;
    } else if (parsedData && typeof parsedData === 'object') {
      errorLabel = parsedData.error;
      errorPath = parsedData.path;
      errorTimestamp = parsedData.timestamp;
      if (parsedData.message) {
        errorMsg = parsedData.message;
      } else if (parsedData.detail) {
        errorMsg = parsedData.detail;
      } else if (parsedData.error) {
        errorMsg = parsedData.error;
      }
    } else if (error.message) {
      errorMsg = error.message;
    }

    const isLogin = isLoginEndpoint(requestUrl);
    const isAuthMe = isAuthMeEndpoint(requestUrl);

    if (status === 401 && !isLogin) {
      clearStoredToken();
      emitUnauthorized({
        message: errorMsg,
        path: errorPath || requestUrl,
        isAuthMe,
      });
    } else if (status === 403 && !isLogin) {
      emitForbidden({
        message: errorMsg,
        path: errorPath || requestUrl,
      });
    }

    return Promise.reject(
      new ApiError(errorMsg, {
        status,
        error: errorLabel,
        path: errorPath || requestUrl,
        timestamp: errorTimestamp,
      })
    );
  }
);
