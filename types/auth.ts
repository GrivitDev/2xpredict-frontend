export type UserRole = 'user' | 'admin';
export type UserStatus = 'pending' | 'active' | 'suspended' | 'deleted';

export interface User {
  userId: string;
  email: string;
  role: UserRole;
  sessionId: string;
  country: string;
  countryCode: string;
  currency: 'NGN' | 'USD';
  username?: string;
  fullName?: string;
  isVerified?: boolean;
  status?: UserStatus;
}

export interface LogoutOptions {
  /** Set false only after another backend action has already revoked the session. */
  revokeServerSession?: boolean;
}

export interface AuthContextType {
  user: User | null;
  token: string | null;
  loading: boolean;
  login: (token: string, responseUser?: Partial<AuthUser>) => void;
  logout: (options?: LogoutOptions) => Promise<void>;
  refreshUser: () => Promise<void>;
}

/** JWT claims and the authenticated identity returned by GET /auth/me. */
export interface AuthUser {
  _id?: string;
  id?: string;
  sub?: string;
  userId?: string;
  email?: string;
  role?: UserRole;
  username?: string;
  fullName?: string;
  isVerified?: boolean;
  emailVerified?: boolean;
  isEmailVerified?: boolean;
  status?: UserStatus;
  sessionId?: string;
  country?: string;
  countryCode?: string;
  currency?: 'NGN' | 'USD';
  [key: string]: any;
}

export type JwtUser = AuthUser;
