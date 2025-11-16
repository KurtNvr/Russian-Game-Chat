import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { apiClient } from '@/lib/api-client';

interface User {
  id: string;
  username: string;
  email: string;
  avatar?: string;
  status: 'online' | 'idle' | 'dnd' | 'offline';
  roles: string[];
}

interface AuthState {
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  isInitialized: boolean;

  // Actions
  login: (username: string, password: string) => Promise<void>;
  register: (username: string, email: string, password: string) => Promise<void>;
  logout: () => void;
  setUser: (user: User) => void;
  setLoading: (loading: boolean) => void;
  checkAuth: () => Promise<boolean>;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      isLoading: false,
      isAuthenticated: false,
      isInitialized: false,

      initialize: async () => {
        try {
          const token = localStorage.getItem('token');
          if (token) {
            // Проверяем токен и получаем пользователя
            const user = await apiClient.getCurrentUser();
            set({ user, isAuthenticated: true, isInitialized: true });
          } else {
            set({ isInitialized: true });
          }
        } catch (error) {
          console.error('Auth initialization error:', error);
          set({ isInitialized: true });
        }
      },

      login: async (username: string, password: string) => {
        set({ isLoading: true });

        try {
          console.log('🔄 AuthStore: Starting login...');

          // Используем наш apiClient
          const response = await apiClient.login({ username, password });

          const user: User = {
            id: response.id,
            username: response.username,
            email: response.email,
            roles: response.roles,
            status: 'online',
            avatar: undefined
          };

          set({
            user,
            isAuthenticated: true,
            isLoading: false
          });

          console.log('✅ AuthStore: Login successful', user);

        } catch (error) {
          console.error('❌ AuthStore: Login failed', error);
          set({
            isLoading: false,
            isAuthenticated: false
          });
          throw error;
        }
      },

      register: async (username: string, email: string, password: string) => {
        set({ isLoading: true });

        try {
          console.log('🔄 AuthStore: Starting registration...');

          // Используем наш apiClient
          const response = await apiClient.register({ username, email, password });

          const user: User = {
            id: response.id,
            username: response.username,
            email: response.email,
            roles: response.roles,
            status: 'online',
            avatar: undefined
          };

          set({
            user,
            isAuthenticated: true,
            isLoading: false
          });

          console.log('✅ AuthStore: Registration successful', user);

        } catch (error) {
          console.error('❌ AuthStore: Registration failed', error);
          set({
            isLoading: false,
            isAuthenticated: false
          });
          throw error;
        }
      },

      logout: () => {
        console.log('🔐 AuthStore: Logging out...');
        apiClient.logout();
        set({
          user: null,
          isAuthenticated: false
        });
      },

      setUser: (user: User) => {
        set({ user });
      },

      setLoading: (loading: boolean) => {
        set({ isLoading: loading });
      },

      checkAuth: async (): Promise<boolean> => {
        try {
          const user = await apiClient.getCurrentUser();
          if (user) {
            set({
              user: user as User,
              isAuthenticated: true
            });
            return true;
          }
        } catch (error) {
          console.log('🔐 AuthStore: User not authenticated');
        }
        return false;
      }
    }),
    {
      name: 'auth-storage',
      partialize: (state) => ({
        user: state.user,
        isAuthenticated: state.isAuthenticated
      })
    }
  )
);