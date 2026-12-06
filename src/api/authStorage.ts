export const AUTH_TOKEN_STORAGE_KEY = 'intibak_auth_token';
const LEGACY_AUTH_KEY = 'committee_auth';

export function getStoredToken(): string | null {
  try {
    return localStorage.getItem(AUTH_TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setStoredToken(token: string): void {
  try {
    localStorage.setItem(AUTH_TOKEN_STORAGE_KEY, token);
    localStorage.removeItem(LEGACY_AUTH_KEY);
  } catch {
    // ignore storage errors
  }
}

export function clearStoredToken(): void {
  try {
    localStorage.removeItem(AUTH_TOKEN_STORAGE_KEY);
    localStorage.removeItem(LEGACY_AUTH_KEY);
  } catch {
    // ignore storage errors
  }
}
