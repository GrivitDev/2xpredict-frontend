'use client';
/* React Query hooks for every users controller endpoint. */
import { useMutation, useQuery } from '@tanstack/react-query';
import type { ApiMutationHookOptions, ApiQueryHookOptions } from '../types/common';
import { usersService } from '../services/users.service';
import type { UpdateProfileArgs } from '../types/endpoint-args/users';
import type { UserProfile } from '../types/users';

export function useGetProfileQuery<TData = UserProfile>(options?: ApiQueryHookOptions<TData>) {
  return useQuery<TData>({
    queryKey: ['users', 'getProfile'],
    queryFn: () => usersService.getProfile<TData>(),
    ...options,
  });
}

export function useUpdateProfileMutation<TData = UserProfile>(options?: ApiMutationHookOptions<TData, UpdateProfileArgs>) {
  return useMutation<TData, Error, UpdateProfileArgs>({
    mutationFn: (args: UpdateProfileArgs) => usersService.updateProfile<TData>(args),
    ...options,
  });
}

export function useDeleteAccountMutation<TData = UserProfile>(options?: ApiMutationHookOptions<TData, void>) {
  return useMutation<TData, Error, void>({
    mutationFn: () => usersService.deleteAccount<TData>(),
    ...options,
  });
}
