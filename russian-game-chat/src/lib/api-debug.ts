// src/lib/api-debug.ts

import { apiClient } from './api-client'

export class ApiDebug {
  static async testAllEndpoints() {
    const results = {
      health: false,
      auth: false,
      servers: false,
      channels: false
    }

    try {
      // Тест здоровья
      try {
        const health = await apiClient.healthCheck()
        results.health = true
        console.log('✅ Health check:', health)
      } catch (error) {
        console.log('❌ Health check failed')
      }

      // Тест аутентификации
      try {
        const user = await apiClient.getCurrentUser()
        results.auth = true
        console.log('✅ Auth check:', user?.username)
      } catch (error) {
        console.log('❌ Auth check failed')
      }

      // Тест серверов
      try {
        const servers = await apiClient.getServers()
        results.servers = true
        console.log('✅ Servers check:', servers.length, 'servers')

        // Тест каналов для первого сервера
        if (servers.length > 0) {
          try {
            const channels = await apiClient.getChannels(servers[0].id)
            results.channels = true
            console.log('✅ Channels check:', channels.length, 'channels')
          } catch (error) {
            console.log('❌ Channels check failed for server:', servers[0].id)
          }
        }
      } catch (error) {
        console.log('❌ Servers check failed')
      }

    } catch (error) {
      console.error('❌ API debug failed:', error)
    }

    console.log('📊 API Status:', results)
    return results
  }
}