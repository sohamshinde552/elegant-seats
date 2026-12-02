import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getMe, login as apiLogin, registerRestaurant as apiRegister, logout as apiLogout } from '../api/auth';
import { User } from '../types/models';
import { clearOfflineCache } from '../db/dexie';

export function useAuth() {
  const queryClient = useQueryClient();

  const { data: user, isLoading } = useQuery<User | null>({
    queryKey: ['auth_user'],
    queryFn: async () => {
      try {
        return await getMe();
      } catch (err: any) {
        return null;
      }
    },
    staleTime: 1000 * 60 * 5, // 5 min
    retry: false,
  });

  const loginMutation = useMutation({
    mutationFn: apiLogin,
    onSuccess: (data) => {
      queryClient.setQueryData(['auth_user'], data.user);
      queryClient.invalidateQueries();
    },
  });

  const registerMutation = useMutation({
    mutationFn: apiRegister,
    onSuccess: (data) => {
      queryClient.setQueryData(['auth_user'], data.user);
      queryClient.invalidateQueries();
    },
  });

  const logoutMutation = useMutation({
    mutationFn: async () => {
      await apiLogout();
      await clearOfflineCache();
    },
    onSuccess: () => {
      queryClient.setQueryData(['auth_user'], null);
      queryClient.clear();
      window.location.href = '/login';
    },
  });

  return {
    user: user || null,
    isLoading,
    isAuthenticated: !!user,
    login: loginMutation.mutateAsync,
    isLoggingIn: loginMutation.isPending,
    loginError: loginMutation.error as Error | null,
    register: registerMutation.mutateAsync,
    isRegistering: registerMutation.isPending,
    registerError: registerMutation.error as Error | null,
    logout: logoutMutation.mutateAsync,
  };
}
