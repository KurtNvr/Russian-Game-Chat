import { apiClient } from './api-client';
import { Server, Channel } from '@/types/api';

export class ServerUtils {
  static async loadServerWithChannels(serverId: string): Promise<{
    server: Server;
    channels: Channel[];
  }> {
    try {
      const [server, channels] = await Promise.all([
        apiClient.getServer(serverId),
        apiClient.getChannels(serverId)
      ]);

      return {
        server,
        channels
      };
    } catch (error) {
      console.error('Error loading server with channels:', error);
      throw error;
    }
  }

  static async loadAllServersWithChannels(): Promise<Array<{
    server: Server;
    channels: Channel[];
  }>> {
    try {
      const servers = await apiClient.getServers();

      const serversWithChannels = await Promise.all(
        servers.map(async (server) => {
          try {
            const channels = await apiClient.getChannels(server.id);
            return {
              server,
              channels
            };
          } catch (error) {
            console.error(`Error loading channels for server ${server.id}:`, error);
            return {
              server,
              channels: []
            };
          }
        })
      );

      return serversWithChannels;
    } catch (error) {
      console.error('Error loading all servers with channels:', error);
      throw error;
    }
  }

  static getServerInitials(serverName: string): string {
    return serverName
      .split(' ')
      .map(word => word.charAt(0))
      .join('')
      .toUpperCase()
      .substring(0, 3);
  }

  static getChannelIcon(channelType: 'TEXT' | 'VOICE'): string {
    return channelType === 'TEXT' ? '#' : '🔊';
  }
}