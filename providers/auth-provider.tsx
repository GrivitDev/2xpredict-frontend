'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { jwtDecode } from 'jwt-decode';
import api from '@/lib/axios';
import { authService, type AuthIdentityResponse } from '@/services/auth.service';
import {
  clearStoredAuthSession,
  getStoredAuthToken,
  storeAuthToken,
} from '@/lib/auth-session';
import type { AuthContextType, AuthUser, User } from '@/types/auth';

interface JwtUser extends AuthUser {
  userId?: string;
  exp?: number;
  iat?: number;
}

const AuthContext = createContext<AuthContextType | null>(null);

function readTokenUser(token: string): AuthUser | null {
  try {
    const payload = jwtDecode<JwtUser>(token);
    if (payload.exp && payload.exp * 1000 <= Date.now()) return null;

    const userId = payload.userId ?? payload.id ?? payload.sub ?? payload._id;
    if (!payload.email || !userId) return null;

    return {
      ...payload,
      id: userId,
      userId,
    };
  } catch {
    return null;
  }
}

function mergeUser(decoded: AuthUser | null, serverUser: unknown): AuthUser | null {
  if (!serverUser || typeof serverUser !== 'object') return decoded;

  const source = serverUser as Partial<AuthUser>;
  if (!source.email) return decoded;

  return {
    ...(decoded ?? {} as AuthUser),
    ...source,
    id: source.id ?? source._id ?? source.userId ?? decoded?.id ?? decoded?.userId,
    userId: source.userId ?? source._id ?? source.id ?? decoded?.userId ?? decoded?.id,
  } as AuthUser;
}

function toContextUser(value: AuthUser | null): User | null {
  if (!value?.email) return null;

  const userId = value.userId ?? value.id ?? value.sub ?? value._id;
  if (!userId) return null;

  return {
    ...value,
    userId,
    email: value.email,
    role: value.role ?? 'user',
    sessionId: value.sessionId ?? '',
    country: value.country ?? '',
    countryCode: value.countryCode ?? '',
    currency: value.currency === 'USD' ? 'USD' : 'NGN',
  };
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  // Invalidates pending /auth/me responses after login, logout, or a newer
  // refresh request so an older response cannot restore a stale account.
  const sessionVersionRef = useRef(0);
  const refreshRequestRef = useRef(0);
  const refreshInFlightRef = useRef<{ token: string; promise: Promise<void> } | null>(null);

  const refreshUser = useCallback(async (requestTimeoutMs = 30_000): Promise<void> => {
    const currentToken = getStoredAuthToken();

    if (!currentToken) {
      refreshRequestRef.current += 1;
      setUser(null);
      setToken(null);
      return;
    }

    const pending = refreshInFlightRef.current;
    if (pending?.token === currentToken) {
      await pending.promise;
      return;
    }

    const decoded = readTokenUser(currentToken);
    if (!decoded) {
      sessionVersionRef.current += 1;
      refreshRequestRef.current += 1;
      clearStoredAuthSession();
      setUser(null);
      setToken(null);
      return;
    }

    const sessionVersion = sessionVersionRef.current;
    const requestId = ++refreshRequestRef.current;

    // Replace stale account data immediately; do not carry fields from a
    // previously authenticated user into the current session.
    setToken(currentToken);
    setUser(decoded);

    const isCurrentRequest = () =>
      sessionVersionRef.current === sessionVersion &&
      refreshRequestRef.current === requestId &&
      getStoredAuthToken() === currentToken;

    const request = (async () => {
      try {
        const response = await authService.getCurrentUser<AuthIdentityResponse>({
          timeout: requestTimeoutMs,
        });

        if (!isCurrentRequest()) return;
        setUser(mergeUser(decoded, response));
      } catch (error: unknown) {
        if (!isCurrentRequest()) return;

        const status = (error as { response?: { status?: number } })?.response?.status;

        // Network/server errors keep the decoded identity available. Only an
        // explicit authentication rejection invalidates the browser session.
        if (status === 401 || status === 403) {
          sessionVersionRef.current += 1;
          refreshRequestRef.current += 1;
          clearStoredAuthSession();
          setUser(null);
          setToken(null);
        }
      }
    })();

    refreshInFlightRef.current = { token: currentToken, promise: request };

    try {
      await request;
    } finally {
      if (refreshInFlightRef.current?.promise === request) {
        refreshInFlightRef.current = null;
      }
    }
  }, []);

  useEffect(() => {
    let active = true;

    const initialize = async () => {
      try {
        if (getStoredAuthToken()) {
          await refreshUser(8_000);
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    void initialize();

    return () => {
      active = false;
    };
  }, [refreshUser]);

  const login = useCallback((newToken: string, responseUser?: Partial<AuthUser>) => {
    const decoded = readTokenUser(newToken);
    if (!decoded) {
      throw new Error('The server returned an invalid or expired JWT.');
    }

    sessionVersionRef.current += 1;
    refreshRequestRef.current += 1;
    refreshInFlightRef.current = null;

    storeAuthToken(newToken);
    setToken(newToken);
    setUser(mergeUser(decoded, responseUser));
    setLoading(false);
  }, []);

  const logout = useCallback(async (options?: { revokeServerSession?: boolean }) => {
    const currentToken = getStoredAuthToken();
    const shouldRevokeServerSession = options?.revokeServerSession !== false;

    // Start revocation with the captured token before clearing browser storage.
    // The explicit header keeps this request valid while local state is cleared.
    const revokeRequest = shouldRevokeServerSession && currentToken
      ? api.patch('/sessions/current/logout', undefined, {
          timeout: 5_000,
          headers: { Authorization: `Bearer ${currentToken}` },
        }).catch(() => undefined)
      : Promise.resolve();

    sessionVersionRef.current += 1;
    refreshRequestRef.current += 1;
    refreshInFlightRef.current = null;

    clearStoredAuthSession();
    setUser(null);
    setToken(null);
    setLoading(false);

    await revokeRequest;
  }, []);

  const contextUser = useMemo(() => toContextUser(user), [user]);
  const value = useMemo<AuthContextType>(
    () => ({ user: contextUser, token, loading, login, logout, refreshUser }),
    [contextUser, token, loading, login, logout, refreshUser],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextType {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider.');
  }

  return context;
}
