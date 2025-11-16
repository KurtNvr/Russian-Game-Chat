// src/lib/connection-checker.ts

import { apiClient } from './api-client';

export class ConnectionChecker {
  static async checkBackendStatus(): Promise<{
    isAvailable: boolean;
    message: string;
    details?: any;
  }> {
    try {
      console.log('🔍 Checking backend connection...');

      // Проверка базового здоровья
      const healthResponse = await fetch('http://localhost:8080/api/health', {
        method: 'GET',
        headers: { 'Content-Type': 'application/json' },
      });

      if (!healthResponse.ok) {
        return {
          isAvailable: false,
          message: `Backend health check failed: ${healthResponse.status} ${healthResponse.statusText}`
        };
      }

      // Проверка доступности аутентификации
      const authResponse = await fetch('http://localhost:8080/api/auth/test', {
        method: 'GET',
        headers: { 'Content-Type': 'application/json' },
      }).catch(() => null);

      return {
        isAvailable: true,
        message: 'Backend is running and accessible',
        details: {
          health: healthResponse.status,
          auth: authResponse?.status || 'N/A'
        }
      };

    } catch (error) {
      console.error('🔍 Connection check failed:', error);
      return {
        isAvailable: false,
        message: `Cannot connect to backend: ${error instanceof Error ? error.message : 'Unknown error'}`,
        details: error
      };
    }
  }

  static async testLogin(credentials: { username: string; password: string }): Promise<{
    success: boolean;
    message: string;
    data?: any;
  }> {
    try {
      console.log('🔐 Testing login with credentials...');
      const result = await apiClient.login(credentials);

      return {
        success: true,
        message: 'Login successful',
        data: result
      };
    } catch (error) {
      return {
        success: false,
        message: error instanceof Error ? error.message : 'Login failed',
        data: error
      };
    }
  }
}