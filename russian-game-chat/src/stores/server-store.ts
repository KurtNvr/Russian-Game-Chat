import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export interface VoiceChannel {
  id: string;
  name: string;
  participants: string[]; // Array of user IDs
  userLimit?: number;
  position: number;
}

export interface TextChannel {
  id: string;
  name: string;
  position: number;
  lastMessage?: string;
  unreadCount?: number;
}

export interface Server {
  id: string;
  name: string;
  description?: string;
  icon?: string;
  ownerId: string;
  members: string[]; // Array of user IDs
  voiceChannels: VoiceChannel[];
  textChannels: TextChannel[];
  createdAt: Date;
  updatedAt: Date;
}

export interface ServerMember {
  id: string;
  username: string;
  avatar?: string;
  status: 'online' | 'idle' | 'dnd' | 'offline';
  isOwner?: boolean;
  joinedAt: Date;
}

interface ServerStore {
  // State
  servers: Server[];
  currentServer: Server | null;
  serverMembers: Map<string, ServerMember[]>; // serverId -> members

  // Actions
  setCurrentServer: (server: Server | null) => void;
  addServer: (server: Omit<Server, 'createdAt' | 'updatedAt'>) => void;
  updateServer: (id: string, server: Partial<Server>) => void;
  deleteServer: (id: string) => void;

  // Voice Channels
  addVoiceChannel: (serverId: string, channel: Omit<VoiceChannel, 'participants'>) => void;
  updateVoiceChannel: (serverId: string, channelId: string, channel: Partial<VoiceChannel>) => void;
  deleteVoiceChannel: (serverId: string, channelId: string) => void;
  addVoiceChannelParticipant: (serverId: string, channelId: string, userId: string) => void;
  removeVoiceChannelParticipant: (serverId: string, channelId: string, userId: string) => void;

  // Text Channels
  addTextChannel: (serverId: string, channel: Omit<TextChannel, 'lastMessage' | 'unreadCount'>) => void;
  updateTextChannel: (serverId: string, channelId: string, channel: Partial<TextChannel>) => void;
  deleteTextChannel: (serverId: string, channelId: string) => void;

  // Members
  setServerMembers: (serverId: string, members: ServerMember[]) => void;
  addServerMember: (serverId: string, member: ServerMember) => void;
  removeServerMember: (serverId: string, userId: string) => void;
  updateServerMember: (serverId: string, userId: string, member: Partial<ServerMember>) => void;

  // Utility
  getServer: (id: string) => Server | undefined;
  getVoiceChannel: (serverId: string, channelId: string) => VoiceChannel | undefined;
  getTextChannel: (serverId: string, channelId: string) => TextChannel | undefined;
}

// Mock data for initial state
const mockServers: Server[] = [
  {
    id: '1',
    name: 'Игровой Сервер',
    description: 'Основной сервер для игр и общения',
    ownerId: '1',
    members: ['1', '2', '3'],
    voiceChannels: [
      {
        id: 'voice-1',
        name: 'Общий голосовой',
        participants: [],
        position: 0
      },
      {
        id: 'voice-2',
        name: 'Команда 1',
        participants: [],
        position: 1
      },
      {
        id: 'voice-3',
        name: 'Команда 2',
        participants: [],
        position: 2
      }
    ],
    textChannels: [
      {
        id: 'text-1',
        name: 'общий-чат',
        position: 0,
        lastMessage: 'Добро пожаловать!',
        unreadCount: 0
      },
      {
        id: 'text-2',
        name: 'игры',
        position: 1,
        unreadCount: 0
      }
    ],
    createdAt: new Date(),
    updatedAt: new Date()
  },
  {
    id: '2',
    name: 'Разработка',
    description: 'Сервер для разработчиков',
    ownerId: '1',
    members: ['1', '4'],
    voiceChannels: [
      {
        id: 'voice-4',
        name: 'Обсуждение',
        participants: [],
        position: 0
      }
    ],
    textChannels: [
      {
        id: 'text-3',
        name: 'general',
        position: 0,
        unreadCount: 0
      }
    ],
    createdAt: new Date(),
    updatedAt: new Date()
  }
];

const mockMembers: Map<string, ServerMember[]> = new Map([
  ['1', [
    {
      id: '1',
      username: 'Администратор',
      status: 'online',
      isOwner: true,
      joinedAt: new Date()
    },
    {
      id: '2',
      username: 'Игрок1',
      status: 'online',
      joinedAt: new Date()
    },
    {
      id: '3',
      username: 'Игрок2',
      status: 'idle',
      joinedAt: new Date()
    }
  ]],
  ['2', [
    {
      id: '1',
      username: 'Администратор',
      status: 'online',
      isOwner: true,
      joinedAt: new Date()
    },
    {
      id: '4',
      username: 'Разработчик',
      status: 'dnd',
      joinedAt: new Date()
    }
  ]]
]);

export const useServerStore = create<ServerStore>()(
  persist(
    (set, get) => ({
      // Initial state
      servers: mockServers,
      currentServer: mockServers[0],
      serverMembers: mockMembers,

      // Server actions
      setCurrentServer: (server) => set({ currentServer: server }),

      addServer: (server) => {
        const newServer: Server = {
          ...server,
          createdAt: new Date(),
          updatedAt: new Date()
        };
        set((state) => ({
          servers: [...state.servers, newServer]
        }));
      },

      updateServer: (id, updatedServer) => set((state) => ({
        servers: state.servers.map(server =>
          server.id === id
            ? { ...server, ...updatedServer, updatedAt: new Date() }
            : server
        ),
        currentServer: state.currentServer?.id === id
          ? { ...state.currentServer, ...updatedServer, updatedAt: new Date() }
          : state.currentServer
      })),

      deleteServer: (id) => set((state) => ({
        servers: state.servers.filter(server => server.id !== id),
        currentServer: state.currentServer?.id === id ? null : state.currentServer
      })),

      // Voice channel actions
      addVoiceChannel: (serverId, channel) => set((state) => ({
        servers: state.servers.map(server =>
          server.id === serverId
            ? {
                ...server,
                voiceChannels: [
                  ...server.voiceChannels,
                  { ...channel, participants: [] }
                ].sort((a, b) => a.position - b.position)
              }
            : server
        )
      })),

      updateVoiceChannel: (serverId, channelId, updatedChannel) => set((state) => ({
        servers: state.servers.map(server =>
          server.id === serverId
            ? {
                ...server,
                voiceChannels: server.voiceChannels.map(channel =>
                  channel.id === channelId
                    ? { ...channel, ...updatedChannel }
                    : channel
                )
              }
            : server
        )
      })),

      deleteVoiceChannel: (serverId, channelId) => set((state) => ({
        servers: state.servers.map(server =>
          server.id === serverId
            ? {
                ...server,
                voiceChannels: server.voiceChannels.filter(channel => channel.id !== channelId)
              }
            : server
        )
      })),

      addVoiceChannelParticipant: (serverId, channelId, userId) => set((state) => ({
        servers: state.servers.map(server =>
          server.id === serverId
            ? {
                ...server,
                voiceChannels: server.voiceChannels.map(channel =>
                  channel.id === channelId
                    ? {
                        ...channel,
                        participants: channel.participants.includes(userId)
                          ? channel.participants
                          : [...channel.participants, userId]
                      }
                    : channel
                )
              }
            : server
        )
      })),

      removeVoiceChannelParticipant: (serverId, channelId, userId) => set((state) => ({
        servers: state.servers.map(server =>
          server.id === serverId
            ? {
                ...server,
                voiceChannels: server.voiceChannels.map(channel =>
                  channel.id === channelId
                    ? {
                        ...channel,
                        participants: channel.participants.filter(id => id !== userId)
                      }
                    : channel
                )
              }
            : server
        )
      })),

      // Text channel actions
      addTextChannel: (serverId, channel) => set((state) => ({
        servers: state.servers.map(server =>
          server.id === serverId
            ? {
                ...server,
                textChannels: [
                  ...server.textChannels,
                  { ...channel, lastMessage: undefined, unreadCount: 0 }
                ].sort((a, b) => a.position - b.position)
              }
            : server
        )
      })),

      updateTextChannel: (serverId, channelId, updatedChannel) => set((state) => ({
        servers: state.servers.map(server =>
          server.id === serverId
            ? {
                ...server,
                textChannels: server.textChannels.map(channel =>
                  channel.id === channelId
                    ? { ...channel, ...updatedChannel }
                    : channel
                )
              }
            : server
        )
      })),

      deleteTextChannel: (serverId, channelId) => set((state) => ({
        servers: state.servers.map(server =>
          server.id === serverId
            ? {
                ...server,
                textChannels: server.textChannels.filter(channel => channel.id !== channelId)
              }
            : server
        )
      })),

      // Member actions
      setServerMembers: (serverId, members) => set((state) => {
        const newMembers = new Map(state.serverMembers);
        newMembers.set(serverId, members);
        return { serverMembers: newMembers };
      }),

      addServerMember: (serverId, member) => set((state) => {
        const newMembers = new Map(state.serverMembers);
        const existingMembers = newMembers.get(serverId) || [];

        if (!existingMembers.find(m => m.id === member.id)) {
          newMembers.set(serverId, [...existingMembers, member]);
        }

        return { serverMembers: newMembers };
      }),

      removeServerMember: (serverId, userId) => set((state) => {
        const newMembers = new Map(state.serverMembers);
        const existingMembers = newMembers.get(serverId) || [];
        newMembers.set(serverId, existingMembers.filter(m => m.id !== userId));

        // Also remove from server members array
        return {
          serverMembers: newMembers,
          servers: state.servers.map(server =>
            server.id === serverId
              ? {
                  ...server,
                  members: server.members.filter(id => id !== userId)
                }
              : server
          )
        };
      }),

      updateServerMember: (serverId, userId, updatedMember) => set((state) => {
        const newMembers = new Map(state.serverMembers);
        const existingMembers = newMembers.get(serverId) || [];

        newMembers.set(serverId, existingMembers.map(member =>
          member.id === userId
            ? { ...member, ...updatedMember }
            : member
        ));

        return { serverMembers: newMembers };
      }),

      // Utility functions
      getServer: (id) => {
        return get().servers.find(server => server.id === id);
      },

      getVoiceChannel: (serverId, channelId) => {
        const server = get().servers.find(s => s.id === serverId);
        return server?.voiceChannels.find(channel => channel.id === channelId);
      },

      getTextChannel: (serverId, channelId) => {
        const server = get().servers.find(s => s.id === serverId);
        return server?.textChannels.find(channel => channel.id === channelId);
      }
    }),
    {
      name: 'server-store',
      partialize: (state) => ({
        servers: state.servers,
        currentServer: state.currentServer
      }),
    }
  )
);

// Export hooks for specific functionality
export const useCurrentServer = () => useServerStore((state) => state.currentServer);
export const useServerVoiceChannels = (serverId: string) =>
  useServerStore((state) => state.servers.find(s => s.id === serverId)?.voiceChannels || []);
export const useServerTextChannels = (serverId: string) =>
  useServerStore((state) => state.servers.find(s => s.id === serverId)?.textChannels || []);