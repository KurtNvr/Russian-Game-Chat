'use client';

import { useState } from 'react';
import { apiClient } from '@/lib/api-client';

export default function TestApiPage() {
  const [results, setResults] = useState<any[]>([]);
  const [isTesting, setIsTesting] = useState(false);

  const addResult = (test: string, status: 'success' | 'error', data: any) => {
    setResults(prev => [...prev, {
      test,
      status,
      data,
      timestamp: new Date().toISOString()
    }]);
  };

  const runAllTests = async () => {
    setIsTesting(true);
    setResults([]);

    try {
      // Тест 1: Проверка здоровья бэкенда
      try {
        const health = await apiClient.checkBackendConnection();
        addResult('Backend Health Check', health ? 'success' : 'error', { available: health });
      } catch (error) {
        addResult('Backend Health Check', 'error', { error: error.message });
      }

      // Тест 2: Логин
      try {
        const loginResult = await apiClient.login({ username: 'admin', password: 'admin123' });
        addResult('Login Test', 'success', loginResult);
      } catch (error) {
        addResult('Login Test', 'error', { error: error.message });
      }

      // Тест 3: Получение текущего пользователя
      try {
        const user = await apiClient.getCurrentUser();
        addResult('Get Current User', 'success', user);
      } catch (error) {
        addResult('Get Current User', 'error', { error: error.message });
      }

      // Тест 4: Получение серверов
      try {
        const servers = await apiClient.getServers();
        addResult('Get Servers', 'success', servers);
      } catch (error) {
        addResult('Get Servers', 'error', { error: error.message });
      }

    } finally {
      setIsTesting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-900 p-8">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-3xl font-bold text-white mb-6">API Тестирование</h1>

        <button
          onClick={runAllTests}
          disabled={isTesting}
          className="bg-blue-500 hover:bg-blue-600 text-white px-6 py-3 rounded-lg disabled:opacity-50 mb-6"
        >
          {isTesting ? 'Тестирование...' : 'Запустить все тесты'}
        </button>

        <div className="space-y-4">
          {results.map((result, index) => (
            <div
              key={index}
              className={`p-4 rounded-lg border ${
                result.status === 'success'
                  ? 'bg-green-900/20 border-green-500'
                  : 'bg-red-900/20 border-red-500'
              }`}
            >
              <div className="flex items-center justify-between mb-2">
                <h3 className="font-semibold text-white">{result.test}</h3>
                <span className={`px-2 py-1 rounded text-xs ${
                  result.status === 'success' ? 'bg-green-500' : 'bg-red-500'
                } text-white`}>
                  {result.status === 'success' ? 'УСПЕХ' : 'ОШИБКА'}
                </span>
              </div>
              <pre className="text-sm text-gray-300 bg-black/30 p-2 rounded overflow-auto">
                {JSON.stringify(result.data, null, 2)}
              </pre>
            </div>
          ))}
        </div>

        {results.length === 0 && !isTesting && (
          <div className="text-gray-400 text-center py-8">
            Нажмите "Запустить все тесты" для проверки API
          </div>
        )}
      </div>
    </div>
  );
}