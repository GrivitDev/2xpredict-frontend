import Cookies from 'js-cookie';

const TOKEN_COOKIE = 'token';
const LEGACY_TOKEN_KEY = 'token';
const LEGACY_USER_KEY = 'user';
const TOKEN_MAX_AGE_DAYS = 7;

function canUseBrowserStorage(): boolean {
  return typeof window !== 'undefined';
}

/**
 * Reads the current browser session token from the existing cookie-first
 * storage contract. localStorage remains a fallback for older sessions.
 */
export function getStoredAuthToken(): string | null {
  if (!canUseBrowserStorage()) return null;

  try {
    return Cookies.get(TOKEN_COOKIE) || window.localStorage.getItem(LEGACY_TOKEN_KEY);
  } catch {
    return Cookies.get(TOKEN_COOKIE) ?? null;
  }
}

/** Persists a new session using the existing cookie-based token contract. */
export function storeAuthToken(token: string): void {
  Cookies.set(TOKEN_COOKIE, token, {
    expires: TOKEN_MAX_AGE_DAYS,
    sameSite: 'lax',
    secure: canUseBrowserStorage() && window.location.protocol === 'https:',
  });

  // Remove stale legacy copies so every request uses the same session token.
  if (!canUseBrowserStorage()) return;

  try {
    window.localStorage.removeItem(LEGACY_TOKEN_KEY);
  } catch {
    // Cookie storage remains the primary session store.
  }
}

/** Clears both current and legacy browser session values. */
export function clearStoredAuthSession(): void {
  Cookies.remove(TOKEN_COOKIE);

  if (!canUseBrowserStorage()) return;

  try {
    window.localStorage.removeItem(LEGACY_TOKEN_KEY);
    window.localStorage.removeItem(LEGACY_USER_KEY);
  } catch {
    // Cookie removal has already been attempted.
  }
}
