/* Generated from backend controller: users/users.controller.ts. */
import { apiRequest } from '../lib/axios';
import type { UpdateProfileArgs } from '../types/endpoint-args/users';
import type { UserProfile } from '../types/users';

export const usersService = {
  getProfile: <TResponse = UserProfile>() => {
    return apiRequest<TResponse>({
      method: 'GET',
      path: '/users/me',
    });
  },
  updateProfile: <TResponse = UserProfile>(args: UpdateProfileArgs) => {
    return apiRequest<TResponse>({
      method: 'PATCH',
      path: '/users/me',
      body: args.body,
    });
  },
  deleteAccount: <TResponse = UserProfile>() => {
    return apiRequest<TResponse>({
      method: 'DELETE',
      path: '/users/me',
    });
  },
} as const;

