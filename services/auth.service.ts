/* Generated from backend controller: auth/auth.controller.ts. */
import { apiRequest, type ApiAxiosConfig } from '../lib/axios';
import type {
  ChangePasswordArgs,
  LoginArgs,
  RegisterArgs,
  RequestEmailChangeArgs,
  RequestPasswordResetArgs,
  ResetPasswordArgs,
  VerifyCurrentEmailForChangeArgs,
  VerifyNewEmailForChangeArgs,
} from '../types/endpoint-args/auth';
import { clearStoredAuthSession, getStoredAuthToken } from '../lib/auth-session';
import type { AuthUser, UserRole, UserStatus } from '../types/auth';
import { otpService } from './otp.service';

export interface GoogleAuthPayload {
  idToken: string;
  referralCode?: string;
  promoCode?: string;
}

export interface AuthSessionResponse {
  message: string;
  token: string;
  user: {
    id: string;
    fullName: string;
    username: string;
    email: string;
    role: UserRole;
    country: string;
    countryCode: string;
    currency: 'NGN' | 'USD';
    isVerified: boolean;
  };
}

/** Exact identity payload returned by backend GET /auth/me (JwtStrategy). */
export interface AuthIdentityResponse extends AuthUser {
  _id: string;
  fullName: string;
  username: string;
  email: string;
  role: UserRole;
  country: string;
  countryCode: string;
  currency: 'NGN' | 'USD';
  isVerified: boolean;
  status: Extract<UserStatus, 'pending' | 'active'>;
  sessionId: string;
}

export const authService = {
  register: <TResponse = any>(args: RegisterArgs) => {
    return apiRequest<TResponse>({
      method: 'POST',
      path: '/auth/register',
      body: args.body,
    });
  },
  login: <TResponse = any>(args: LoginArgs) => {
    return apiRequest<TResponse>({
      method: 'POST',
      path: '/auth/login',
      body: args.body,
    });
  },
  googleAuth: <TResponse = AuthSessionResponse>(args: { body: GoogleAuthPayload }) => {
    return apiRequest<TResponse>({
      method: 'POST',
      path: '/auth/google',
      body: args.body,
    });
  },
  getCurrentUser: <TResponse = AuthIdentityResponse>(config?: ApiAxiosConfig) => {
    return apiRequest<TResponse>({
      method: 'GET',
      path: '/auth/me',
      config,
    });
  },
  requestPasswordReset: <TResponse = any>(args: RequestPasswordResetArgs) => {
    return apiRequest<TResponse>({
      method: 'POST',
      path: '/auth/request-password-reset',
      body: { email: args.body.email },
    });
  },
  resetPassword: <TResponse = any>(args: ResetPasswordArgs) => {
    return apiRequest<TResponse>({
      method: 'POST',
      path: '/auth/reset-password',
      body: args.body,
    });
  },
  requestEmailChange: <TResponse = any>(args: RequestEmailChangeArgs) => {
    return apiRequest<TResponse>({
      method: 'POST',
      path: '/auth/email-change/request',
      body: args.body,
    });
  },
  verifyCurrentEmailForChange: <TResponse = any>(args: VerifyCurrentEmailForChangeArgs) => {
    return apiRequest<TResponse>({
      method: 'POST',
      path: '/auth/email-change/verify-current',
      body: args.body,
    });
  },
  verifyNewEmailForChange: <TResponse = any>(args: VerifyNewEmailForChangeArgs) => {
    return apiRequest<TResponse>({
      method: 'POST',
      path: '/auth/email-change/verify-new',
      body: args.body,
    });
  },
  changePassword: <TResponse = any>(args: ChangePasswordArgs) => {
    return apiRequest<TResponse>({
      method: 'POST',
      path: '/auth/change-password',
      body: args.body,
    });
  },
} as const;

export async function registerUser(payload: Record<string, unknown>) {
  return authService.register<any>({ body: payload as never });
}

export async function loginUser(payload: { email: string; password: string }) {
  return authService.login<AuthSessionResponse>({ body: payload as never });
}

export async function googleAuthUser(payload: GoogleAuthPayload) {
  return authService.googleAuth<AuthSessionResponse>({ body: payload });
}

export async function verifyOtp(payload: Record<string, unknown> | string, code?: string) {
  const body = typeof payload === 'string' ? { email: payload, code: code ?? '' } : payload;
  return otpService.verifyOtp<any>({
    body: {
      email: String((body as any).email ?? ''),
      code: String((body as any).code ?? (body as any).otp ?? ''),
    },
  });
}

export async function resendOtp(payload: Record<string, unknown> | string) {
  const body = typeof payload === 'string' ? { email: payload } : payload;
  return otpService.resendOtp<any>({ body: { email: String((body as any).email ?? '') } });
}

export async function changePassword(payload: Record<string, unknown>) {
  return authService.changePassword<any>({ body: payload as never });
}

export async function logoutUser() {
  const token = getStoredAuthToken();

  try {
    if (token) {
      await apiRequest<{ message: string }>({
        method: 'PATCH',
        path: '/sessions/current/logout',
        config: {
          timeout: 5_000,
          headers: { Authorization: `Bearer ${token}` },
        },
      });
    }
  } finally {
    clearStoredAuthSession();
  }
}
