import { apiClient } from './api-client';
import { useAuthStore } from '@/stores/auth-store';

export class AppInitializer {
  static async initialize() {
    try {
      // Проверяем есть ли токен
      const token = localStorage.getItem('auth_token');
      if (!token) {
        return null;
      }

      // Получаем данные пользователя
      const user = await apiClient.getCurrentUser();

      // Обновляем store
      useAuthStore.getState().setUser(user);

      return user;
    } catch (error) {
      console.error('Failed to initialize app:', error);
      // Если токен невалидный - очищаем
      localStorage.removeItem('auth_token');
      return null;
    }
  }
}