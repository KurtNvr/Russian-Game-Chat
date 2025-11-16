class ApiClient {
  private baseURL = 'http://localhost:8080/api';
  private token: string | null = null;

  constructor() {
    this.loadToken();
    console.log('🔄 ApiClient initialized, baseURL:', this.baseURL);
  }

  private loadToken() {
    if (typeof window !== 'undefined') {
      this.token = localStorage.getItem('authToken');
      console.log('🔑 Loaded token from storage:', this.token ? 'YES' : 'NO');
    }
  }

  async getVoiceToken(): Promise<string> {
    const token = this.getToken();
    if (!token) {
      throw new Error('No authentication token available');
    }

    // Для простоты используем тот же токен, но можно добавить отдельный endpoint
    return token;
  }

  private async request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
    const url = `${this.baseURL}${endpoint}`;

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...(this.token && { 'Authorization': `Bearer ${this.token}` }),
      ...options.headers,
    };

    const config: RequestInit = {
      headers,
      ...options,
    };

    try {
      console.log(`🔄 API Request: ${options.method || 'GET'} ${url}`, {
        method: options.method || 'GET',
        headers: headers
      });

      const response = await fetch(url, config);
      console.log(`📡 API Response status: ${response.status} ${response.statusText}`);

      // Обработка 401 Unauthorized
      if (response.status === 401) {
        this.handleUnauthorized();
        throw new Error('Authentication required');
      }

      if (!response.ok) {
        let errorMessage = `HTTP error! status: ${response.status}`;
        let errorDetails: any = {};

        try {
          const errorText = await response.text();
          if (errorText) {
            errorDetails = JSON.parse(errorText);
            errorMessage = errorDetails.message || errorDetails.error || errorMessage;
          }
        } catch {
          // Если не удалось распарсить JSON, используем стандартное сообщение
        }

        console.error('❌ API Error details:', {
          status: response.status,
          statusText: response.statusText,
          endpoint,
          details: errorDetails
        });

        throw new Error(errorMessage);
      }

      // Для пустых ответов (204 No Content)
      if (response.status === 204) {
        return {} as T;
      }

      const responseText = await response.text();
      let data;

      if (responseText) {
        try {
          data = JSON.parse(responseText);
        } catch (parseError) {
          console.error('❌ Failed to parse JSON response:', parseError);
          throw new Error('Invalid JSON response from server');
        }
      } else {
        data = {};
      }

      console.log(`✅ API Success: ${options.method || 'GET'} ${url}`, data);
      return data;

    } catch (error) {
      console.error(`❌ API request failed: ${options.method || 'GET'} ${url}`, error);

      if (error instanceof TypeError && error.message === 'Failed to fetch') {
        throw new Error('Не удалось подключиться к серверу. Убедитесь, что бэкенд запущен на localhost:8080');
      }

      throw error;
    }
  }

  private handleUnauthorized() {
    console.log('🔐 Handling unauthorized access');
    this.token = null;
    if (typeof window !== 'undefined') {
      localStorage.removeItem('authToken');
      localStorage.removeItem('user');
      // Редирект на логин только если мы не на странице логина/регистрации
      if (!window.location.pathname.includes('/login') &&
          !window.location.pathname.includes('/register')) {
        window.location.href = '/login';
      }
    }
  }

  // ========== АУТЕНТИФИКАЦИЯ ==========

  // Проверка валидности токена
  async validateToken(): Promise<boolean> {
    try {
      console.log('🔐 Validating token...');

      if (!this.token) {
        console.log('❌ No token found for validation');
        return false;
      }

      // Пробуем проверить токен через endpoint /auth/validate
      const response = await this.request<{
        token: string;
        username: string;
        id: number;
        email: string;
        roles: string[];
      }>('/auth/validate');

      console.log('✅ Token is valid via API validation');

      // Обновляем токен если сервер вернул новый
      if (response.token && response.token !== this.token) {
        this.token = response.token;
        localStorage.setItem('authToken', response.token);
        console.log('🔄 Token refreshed');
      }

      return true;

    } catch (error) {
      console.error('❌ Token validation failed:', error);
      return false;
    }
  }

  // Проверка подключения к бэкенду
  async checkBackendConnection(): Promise<boolean> {
    try {
      const response = await fetch('http://localhost:8080/api/health', {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      });
      console.log('🏥 Health check response:', response.status, response.statusText);
      return response.ok;
    } catch (error) {
      console.error('❌ Backend connection check failed:', error);
      return false;
    }
  }

  // Логин - ОБНОВЛЕННАЯ ВЕРСИЯ ДЛЯ РЕАЛЬНОГО БЭКЕНДА
  async login(credentials: { username: string; password: string }) {
    console.log('🔐 Starting login process...', {
      username: credentials.username,
      backend: this.baseURL
    });

    // Сначала проверяем доступность бэкенда
    const isBackendAvailable = await this.checkBackendConnection();
    console.log('🌐 Backend available:', isBackendAvailable);

    if (!isBackendAvailable) {
      throw new Error('Бэкенд недоступен. Убедитесь, что Spring Boot приложение запущено на localhost:8080');
    }

    try {
      console.log('📤 Sending login request to /auth/signin');

      // ИСПОЛЬЗУЕМ ПРЯМОЙ FETCH К РЕАЛЬНОМУ БЭКЕНДУ
      const response = await fetch('http://localhost:8080/api/auth/signin', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          username: credentials.username,
          password: credentials.password
        }),
      });

      console.log('📡 Login response status:', response.status);

      if (!response.ok) {
        let errorMessage = 'Login failed';
        try {
          const errorData = await response.json();
          errorMessage = errorData.message || errorMessage;
        } catch {
          // Если не удалось распарсить JSON
        }
        throw new Error(errorMessage);
      }

      const responseData = await response.json();
      console.log('✅ Login response received:', responseData);

      // Spring Boot возвращает данные в формате:
      // { token, id, username, email, roles }
      if (responseData.token) {
        this.token = responseData.token;
        if (typeof window !== 'undefined') {
          localStorage.setItem('authToken', responseData.token);
          localStorage.setItem('user', JSON.stringify({
            id: responseData.id,
            username: responseData.username,
            email: responseData.email,
            roles: responseData.roles || ['ROLE_USER']
          }));
          console.log('💾 Token saved to localStorage');
        }
      }

      return responseData;

    } catch (error) {
      console.error('❌ Login process failed:', error);
      throw error;
    }
  }

  // Регистрация - ОБНОВЛЕННАЯ ВЕРСИЯ ДЛЯ РЕАЛЬНОГО БЭКЕНДА
  async register(credentials: { username: string; email: string; password: string }) {
    console.log('👤 Starting registration process...');

    const isBackendAvailable = await this.checkBackendConnection();
    if (!isBackendAvailable) {
      throw new Error('Бэкенд недоступен. Убедитесь, что Spring Boot приложение запущено на localhost:8080');
    }

    try {
      console.log('📤 Sending registration request to /auth/signup');

      // ИСПОЛЬЗУЕМ ПРЯМОЙ FETCH К РЕАЛЬНОМУ БЭКЕНДУ
      const response = await fetch('http://localhost:8080/api/auth/signup', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          username: credentials.username,
          email: credentials.email,
          password: credentials.password,
          roles: ['user'] // Spring Boot ожидает массив ролей
        }),
      });

      console.log('📡 Registration response status:', response.status);

      if (!response.ok) {
        let errorMessage = 'Registration failed';
        try {
          const errorData = await response.json();
          errorMessage = errorData.message || errorMessage;
        } catch {
          // Если не удалось распарсить JSON
        }
        throw new Error(errorMessage);
      }

      const responseData = await response.json();
      console.log('✅ Registration response received:', responseData);

      // После успешной регистрации автоматически логиним пользователя
      if (responseData.message === 'User registered successfully!') {
        console.log('🔄 Auto-login after registration');
        return this.login({
          username: credentials.username,
          password: credentials.password
        });
      }

      return responseData;

    } catch (error) {
      console.error('❌ Registration process failed:', error);
      throw error;
    }
  }

  // Выход
  async logout() {
    try {
      console.log('🔐 Starting logout process...');

      const response = await this.request<{ message: string }>('/auth/signout', {
        method: 'POST',
      });

      console.log('✅ Logout successful:', response.message);

    } catch (error) {
      console.error('❌ Logout API call failed:', error);
      // Даже если API вызов не удался, очищаем локальное хранилище
    } finally {
      // Всегда очищаем локальные данные
      this.token = null;
      if (typeof window !== 'undefined') {
        localStorage.removeItem('authToken');
        localStorage.removeItem('user');
        console.log('🧹 Local storage cleared');
      }
    }
  }

  // ========== ПОЛЬЗОВАТЕЛИ ==========

  // Получение текущего пользователя
  async getCurrentUser() {
    try {
      console.log('👤 Getting current user from API...');

      // Сначала пробуем получить из API
      try {
        const user = await this.request<any>('/users/me');
        console.log('✅ Current user from API:', user);

        // Сохраняем в localStorage
        if (typeof window !== 'undefined') {
          localStorage.setItem('user', JSON.stringify(user));
        }

        return user;
      } catch (apiError) {
        console.log('🔄 API endpoint /users/me not available, trying fallback...');

        // Fallback на localStorage
        if (typeof window !== 'undefined') {
          const userStr = localStorage.getItem('user');
          if (userStr) {
            try {
              const user = JSON.parse(userStr);
              console.log('👤 Using user from localStorage:', user);
              return user;
            } catch (parseError) {
              console.error('❌ Failed to parse user from localStorage:', parseError);
            }
          }
        }

        throw new Error('User not authenticated');
      }

    } catch (error) {
      console.error('❌ Failed to get current user:', error);
      throw new Error('User not authenticated');
    }
  }

  // Поиск пользователей
  async searchUsers(query: string): Promise<any[]> {
    return this.request<any[]>(`/users/search?q=${encodeURIComponent(query)}`);
  }

  // ========== СЕРВЕРЫ ==========

  async getServers(): Promise<any[]> {
    try {
      console.log('🔄 Fetching servers from API...');

      const servers = await this.request<any[]>('/servers');
      console.log(`✅ Servers loaded successfully: ${servers.length} servers`);

      // Добавляем заглушки для каналов если их нет в ответе
      return servers.map(server => ({
        ...server,
        channels: server.channels || [],
        id: server.id?.toString() || Math.random().toString(), // Ensure ID is string
        name: server.name || 'Unnamed Server',
        description: server.description || 'No description'
      }));
    } catch (error) {
      console.error('❌ Error loading servers from API:', error);

      // Возвращаем демо-серверы при ошибке
      const demoUser = await this.getCurrentUser().catch(() => ({
        id: '1',
        username: 'DemoUser',
        email: 'demo@example.com',
        roles: ['USER']
      }));

      const demoServer = {
        id: '1',
        name: 'Russian Gaming Community',
        description: 'Главное русскоязычное игровое сообщество',
        owner: demoUser,
        channels: [
          { id: '1', name: 'general', type: 'text', position: 1 },
          { id: '2', name: 'gaming', type: 'text', position: 2 },
          { id: '3', name: 'music', type: 'voice', position: 3 }
        ],
        members: [demoUser],
        createdAt: new Date().toISOString(),
        isPublic: true
      };

      console.log('🔧 Using demo server data due to API error');
      return [demoServer];
    }
  }

  async createServer(data: { name: string; description?: string }) {
    return this.request<{ id: string; name: string }>('/servers', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async getServer(serverId: string) {
    return this.request<any>(`/servers/${serverId}`);
  }

  // ========== КАНАЛЫ ==========

  async getChannels(serverId: string): Promise<any[]> {
    try {
      console.log(`🔄 Loading channels for server ${serverId}...`);

      let channels: any[] = [];

      try {
        // Вариант 1: /servers/{id}/channels
        channels = await this.request<any[]>(`/servers/${serverId}/channels`);
        console.log(`✅ Channels loaded via /servers/{id}/channels:`, channels.length);
      } catch (error) {
        console.log(`🔄 Trying alternative endpoint for server ${serverId} channels`);

        try {
          // Вариант 2: /channels?serverId={id}
          channels = await this.request<any[]>(`/channels?serverId=${serverId}`);
          console.log(`✅ Channels loaded via /channels?serverId:`, channels.length);
        } catch (secondError) {
          console.log(`🔄 Both channel endpoints failed, using empty array`);
          channels = [];
        }
      }

      // Обеспечиваем правильную структуру каналов
      return channels.map(channel => ({
        id: channel.id?.toString() || Math.random().toString(),
        name: channel.name || 'Unnamed Channel',
        type: channel.type || 'text',
        position: channel.position || 1,
        serverId: channel.serverId || serverId
      }));

    } catch (error) {
      console.error(`❌ Error loading channels for server ${serverId}:`, error);

      // Возвращаем демо-каналы при ошибке
      return [
        { id: '1', name: 'general', type: 'text', position: 1, serverId },
        { id: '2', name: 'gaming', type: 'text', position: 2, serverId },
        { id: '3', name: 'music', type: 'voice', position: 3, serverId }
      ];
    }
  }

  async createChannel(serverId: string, data: { name: string; type: 'TEXT' | 'VOICE' }) {
    return this.request<any>(`/servers/${serverId}/channels`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  // ========== СООБЩЕНИЯ ==========

  async getChannelMessages(channelId: string) {
    return this.request<Array<{
      id: string;
      content: string;
      username: string;
      timestamp: string;
      sender: any;
      messageType: string;
    }>>(`/channels/${channelId}/messages`);
  }

  async sendMessage(channelId: string, content: string) {
    return this.request<{ id: string; content: string }>(`/channels/${channelId}/messages`, {
      method: 'POST',
      body: JSON.stringify({ content }),
    });
  }

  // ========== ДРУЗЬЯ ==========

  async getFriends() {
    return this.request<any[]>('/friends');
  }

  async getFriendRequests() {
    return this.request<any[]>('/friends/requests');
  }

  async sendFriendRequest(userId: string): Promise<any> {
    return this.request<any>(`/friends/request/${userId}`, {
      method: 'POST',
    });
  }

  async acceptFriendRequest(requestId: string): Promise<any> {
    return this.request<any>(`/friends/accept/${requestId}`, {
      method: 'POST',
    });
  }

  async declineFriendRequest(requestId: string): Promise<void> {
    return this.request<void>(`/friends/decline/${requestId}`, {
      method: 'POST',
    });
  }

  async removeFriend(friendId: string): Promise<void> {
    return this.request<void>(`/friends/${friendId}`, {
      method: 'DELETE',
    });
  }

  // ========== WEBRTC ==========

  async getWebRTCConfig() {
    return this.request<any>('/webrtc/config');
  }

  async getWebRTCStatus() {
    return this.request<any>('/webrtc/system-status');
  }

  // ========== УТИЛИТЫ ==========

  async healthCheck() {
    return this.request<{ status: string; timestamp: string }>('/health');
  }

  // Устанавливаем токен
  setToken(token: string) {
    this.token = token;
    if (typeof window !== 'undefined') {
      localStorage.setItem('authToken', token);
    }
  }

  getToken(): string | null {
    return this.token;
  }

  // Проверка аутентификации
  isAuthenticated(): boolean {
    return !!this.token;
  }
}

export const apiClient = new ApiClient();