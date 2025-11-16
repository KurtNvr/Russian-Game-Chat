'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { apiClient } from '@/lib/api-client';
import { ConnectionError } from '@/components/error/connection-error';
import { useState } from 'react';

export default function HomePage() {
  const router = useRouter();
  const [isChecking, setIsChecking] = useState(true);
  const [isBackendAvailable, setIsBackendAvailable] = useState(true);

  useEffect(() => {
    checkAuthAndRedirect();
  }, [router]);

  const checkAuthAndRedirect = async () => {
    try {
      setIsChecking(true);

      // Проверяем доступность бэкенда
      const backendAvailable = await apiClient.checkBackendConnection();
      setIsBackendAvailable(backendAvailable);

      if (!backendAvailable) {
        setIsChecking(false);
        return;
      }

      // Проверяем аутентификацию
      if (apiClient.isAuthenticated()) {
        try {
          // Проверяем валидность токена
          await apiClient.getCurrentUser();
          router.push('/app');
        } catch (error) {
          // Если токен невалидный, редиректим на логин
          console.log('Token invalid, redirecting to login');
          router.push('/login');
        }
      } else {
        // Не аутентифицирован - на логин
        router.push('/login');
      }
    } catch (error) {
      console.error('Redirect error:', error);
      // При любой ошибке редиректим на логин
      router.push('/login');
    } finally {
      setIsChecking(false);
    }
  };

  const handleRetry = () => {
    checkAuthAndRedirect();
  };

  if (isChecking) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-white text-lg">Проверка подключения...</p>
        </div>
      </div>
    );
  }

  if (!isBackendAvailable) {
    return <ConnectionError onRetry={handleRetry} />;
  }

  return (
    <div className="min-h-screen bg-gray-900 flex items-center justify-center">
      <div className="text-center">
        <div className="w-16 h-16 border-4 border-blue-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
        <p className="text-white text-lg">Перенаправление...</p>
      </div>
    </div>
  );
}