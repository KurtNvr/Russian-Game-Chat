import { apiClient } from '@/lib/api-client';

// Временные интерфейсы для работы с API
interface User {
  id: string;
  username: string;
  email: string;
  status: string;
  avatarUrl?: string;
  createdAt: string;
}

interface Server {
  id: string;
  name: string;
  description?: string;
  owner: User;
  channels: Channel[];
  members: User[];
  createdAt: string;
  iconUrl?: string;
}

interface Channel {
  id: string;
  name: string;
  type: 'TEXT' | 'VOICE';
  serverId: string;
  position: number;
  createdAt: string;
}

interface ChatMessage {
  id: string;
  content: string;
  userId: string;
  username: string;
  channelId: string;
  timestamp: string;
  type: string;
}

class AppService {
  private currentUser: User | null = null;
  private currentServer: Server | null = null;
  private currentChannel: Channel | null = null;

  async initialize(): Promise<{ user: User | null; servers: Server[] }> {
    try {
      console.log('🔄 Initializing app service...');

      // Проверяем доступность бэкенда
      const isBackendAvailable = await apiClient.checkBackendConnection();
      if (!isBackendAvailable) {
        console.error('❌ Backend is not available');
        return { user: null, servers: [] };
      }

      // Проверяем аутентификацию
      if (!apiClient.isAuthenticated()) {
        console.log('🔐 User not authenticated');
        return { user: null, servers: [] };
      }

      const user = await apiClient.getCurrentUser();
      this.currentUser = user;

      // Загружаем серверы
      const servers = await apiClient.getServers();
      console.log(`✅ Loaded ${servers.length} servers`);

      return { user, servers };
    } catch (error) {
      console.error('❌ Initialization error:', error);
      // Если ошибка аутентификации, очищаем токен
      if (error instanceof Error && error.message.includes('Authentication')) {
        apiClient.logout();
      }
      return { user: null, servers: [] };
    }
  }

  async login(username: string, password: string): Promise<void> {
    try {
      console.log('🔄 Attempting login...');
      await apiClient.login({ username, password });
      await this.initialize();
      console.log('✅ Login successful');
    } catch (error) {
      console.error('❌ Login failed:', error);
      throw error;
    }
  }

  async logout(): Promise<void> {
    try {
      await apiClient.logout();
      this.currentUser = null;
      this.currentServer = null;
      this.currentChannel = null;
      console.log('✅ Logout successful');
    } catch (error) {
      console.error('❌ Logout error:', error);
      throw error;
    }
  }

  async setCurrentServer(serverId: string): Promise<void> {
    try {
      const servers = await apiClient.getServers();
      this.currentServer = servers.find(s => s.id === serverId) || null;
      this.currentChannel = null;
      console.log(`✅ Set current server: ${this.currentServer?.name}`);
    } catch (error) {
      console.error('❌ Failed to set current server:', error);
      throw error;
    }
  }

  async setCurrentChannel(channelId: string): Promise<void> {
    if (!this.currentServer) throw new Error('No server selected');

    try {
      const channels = await apiClient.getChannels(this.currentServer.id);
      this.currentChannel = channels.find(c => c.id === channelId) || null;
      console.log(`✅ Set current channel: ${this.currentChannel?.name}`);
    } catch (error) {
      console.error('❌ Failed to set current channel:', error);
      throw error;
    }
  }

  async getChannelMessages(channelId: string): Promise<ChatMessage[]> {
    try {
      const messages = await apiClient.getChannelMessages(channelId);
      console.log(`✅ Loaded ${messages.length} messages for channel ${channelId}`);
      return messages;
    } catch (error) {
      console.error('❌ Failed to load channel messages:', error);
      throw error;
    }
  }

  async sendMessage(content: string): Promise<ChatMessage> {
    if (!this.currentChannel) throw new Error('No channel selected');

    try {
      const response = await apiClient.sendMessage(this.currentChannel.id, content);

      // Создаем объект сообщения на основе ответа API
      const message: ChatMessage = {
        id: response.id,
        content: response.content,
        userId: this.currentUser?.id || '',
        username: this.currentUser?.username || 'Unknown',
        channelId: this.currentChannel.id,
        timestamp: new Date().toISOString(),
        type: 'text'
      };

      console.log('✅ Message sent successfully');
      return message;
    } catch (error) {
      console.error('❌ Failed to send message:', error);
      throw error;
    }
  }

  getCurrentUser(): User | null {
    return this.currentUser;
  }

  getCurrentServer(): Server | null {
    return this.currentServer;
  }

  getCurrentChannel(): Channel | null {
    return this.currentChannel;
  }
}

export const appService = new AppService();