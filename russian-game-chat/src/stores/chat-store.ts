import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { FileAttachment } from '@/types/files';

export interface Message {
  id: string;
  content: string;
  authorId: string;
  authorName: string;
  channelId: string;
  timestamp: Date;
  edited?: boolean;
  attachments?: FileAttachment[];
  reactions?: Reaction[];
  user?: {
    id: string;
    username: string;
    avatar?: string;
  };
  // Для временных сообщений
  isTemp?: boolean;
  uploadProgress?: number;
}

export interface Channel {
  id: string;
  name: string;
  type: 'text' | 'voice';
  position: number;
  lastMessage?: string;
  unreadCount?: number;
}

export interface Reaction {
  emoji: string;
  users: string[];
}

export interface TypingUser {
  userId: string;
  userName: string;
  lastTypingTime: number;
}

interface ChatState {
  // State
  messages: { [channelId: string]: Message[] };
  channels: Channel[];
  currentChannel: Channel | null;
  typingUsers: { [channelId: string]: TypingUser[] };
  isLoadingMessages: boolean;

  // Actions
  setCurrentChannel: (channel: Channel | null) => void;
  addMessage: (message: Message) => void;
  editMessage: (messageId: string, content: string) => void;
  deleteMessage: (messageId: string) => void;
  addReaction: (messageId: string, emoji: string, userId: string) => void;
  removeReaction: (messageId: string, emoji: string, userId: string) => void;

  // File attachments
  addMessageAttachment: (messageId: string, file: FileAttachment) => void;
  removeMessageAttachment: (messageId: string, fileId: string) => void;
  updateMessageAttachments: (messageId: string, attachments: FileAttachment[]) => void;

  // Typing indicators
  setTypingUser: (userId: string, userName: string, isTyping: boolean) => void;
  getTypingUsers: (channelId: string) => string[];
  clearExpiredTypingUsers: (channelId: string) => void;

  // Channel management
  setChannels: (channels: Channel[]) => void;
  setMessages: (channelId: string, messages: Message[]) => void;
  clearChannelMessages: (channelId: string) => void;

  // Message utilities
  getChannelMessages: (channelId: string) => Message[];
  getMessageById: (messageId: string) => Message | undefined;

  // API
  loadChannelHistory: (channelId: string) => Promise<void>;
}

export const useChatStore = create<ChatState>()(
  persist(
    (set, get) => ({
      // Initial state
      messages: {},
      channels: [],
      currentChannel: null,
      typingUsers: {},
      isLoadingMessages: false,

      // Channel management
      setChannels: (channels) => set({ channels }),

      setMessages: (channelId, messages) => set((state) => ({
        messages: {
          ...state.messages,
          [channelId]: messages
        }
      })),

      clearChannelMessages: (channelId) => set((state) => ({
        messages: {
          ...state.messages,
          [channelId]: []
        }
      })),

      loadChannelHistory: async (channelId: string) => {
        set({ isLoadingMessages: true });
        try {
          const demoMessages: Message[] = [
            {
              id: 'welcome-1',
              content: 'Добро пожаловать в канал! 🎉',
              authorId: 'system',
              authorName: 'System',
              channelId: channelId,
              timestamp: new Date(),
              user: {
                id: 'system',
                username: 'System'
              }
            },
            {
              id: 'welcome-2',
              content: 'Это тестовые сообщения для демонстрации',
              authorId: 'demo-user',
              authorName: 'DemoUser',
              channelId: channelId,
              timestamp: new Date(Date.now() - 300000),
              user: {
                id: 'demo-user',
                username: 'DemoUser'
              }
            },
            {
              id: 'welcome-3',
              content: 'Теперь можно прикреплять файлы к сообщениям! 📎',
              authorId: 'demo-user',
              authorName: 'DemoUser',
              channelId: channelId,
              timestamp: new Date(Date.now() - 60000),
              attachments: [
                {
                  id: 'demo-file-1',
                  name: 'example-image.jpg',
                  url: '/demo/example-image.jpg',
                  type: 'image' as const,
                  size: 1024000,
                  uploadedAt: new Date().toISOString(),
                  uploadedBy: 'demo-user',
                  dimensions: { width: 800, height: 600 }
                }
              ],
              user: {
                id: 'demo-user',
                username: 'DemoUser'
              }
            }
          ];

          set((state) => ({
            messages: {
              ...state.messages,
              [channelId]: demoMessages
            },
            isLoadingMessages: false
          }));

        } catch (error) {
          console.error('Failed to load channel history:', error);
          set({ isLoadingMessages: false });
        }
      },

      // Channel actions
      setCurrentChannel: (channel) => set({ currentChannel: channel }),

      // Message actions
      addMessage: (message) => set((state) => {
        const channelMessages = state.messages[message.channelId] || [];

        // Проверяем дубликаты перед добавлением
        const messageExists = channelMessages.some(msg => msg.id === message.id);
        if (messageExists) {
          console.log('⚠️ Message already exists, skipping:', message.id);
          return state;
        }

        // Гарантируем что timestamp это Date объект
        const processedMessage = {
          ...message,
          timestamp: message.timestamp instanceof Date ? message.timestamp : new Date(message.timestamp)
        };

        return {
          messages: {
            ...state.messages,
            [message.channelId]: [...channelMessages, processedMessage]
          }
        };
      }),

      editMessage: (messageId, content) => set((state) => ({
        messages: Object.keys(state.messages).reduce((acc, channelId) => {
          acc[channelId] = state.messages[channelId].map(msg =>
            msg.id === messageId
              ? { ...msg, content, edited: true }
              : msg
          );
          return acc;
        }, {} as { [channelId: string]: Message[] })
      })),

      deleteMessage: (messageId) => set((state) => ({
        messages: Object.keys(state.messages).reduce((acc, channelId) => {
          acc[channelId] = state.messages[channelId].filter(msg => msg.id !== messageId);
          return acc;
        }, {} as { [channelId: string]: Message[] })
      })),

      // File attachment actions
      addMessageAttachment: (messageId, file) => set((state) => ({
        messages: Object.keys(state.messages).reduce((acc, channelId) => {
          acc[channelId] = state.messages[channelId].map(msg => {
            if (msg.id !== messageId) return msg;

            const existingAttachments = msg.attachments || [];
            const fileExists = existingAttachments.some(att => att.id === file.id);

            if (fileExists) {
              console.log('⚠️ File already attached to message:', file.id);
              return msg;
            }

            return {
              ...msg,
              attachments: [...existingAttachments, file]
            };
          });
          return acc;
        }, {} as { [channelId: string]: Message[] })
      })),

      removeMessageAttachment: (messageId, fileId) => set((state) => ({
        messages: Object.keys(state.messages).reduce((acc, channelId) => {
          acc[channelId] = state.messages[channelId].map(msg => {
            if (msg.id !== messageId) return msg;

            return {
              ...msg,
              attachments: msg.attachments?.filter(att => att.id !== fileId) || []
            };
          });
          return acc;
        }, {} as { [channelId: string]: Message[] })
      })),

      updateMessageAttachments: (messageId, attachments) => set((state) => ({
        messages: Object.keys(state.messages).reduce((acc, channelId) => {
          acc[channelId] = state.messages[channelId].map(msg =>
            msg.id === messageId
              ? { ...msg, attachments }
              : msg
          );
          return acc;
        }, {} as { [channelId: string]: Message[] })
      })),

      addReaction: (messageId, emoji, userId) => set((state) => ({
        messages: Object.keys(state.messages).reduce((acc, channelId) => {
          acc[channelId] = state.messages[channelId].map(msg => {
            if (msg.id !== messageId) return msg;

            const existingReaction = msg.reactions?.find(r => r.emoji === emoji);
            if (existingReaction) {
              return {
                ...msg,
                reactions: msg.reactions?.map(r =>
                  r.emoji === emoji
                    ? { ...r, users: [...r.users, userId] }
                    : r
                )
              };
            } else {
              return {
                ...msg,
                reactions: [...(msg.reactions || []), { emoji, users: [userId] }]
              };
            }
          });
          return acc;
        }, {} as { [channelId: string]: Message[] })
      })),

      removeReaction: (messageId, emoji, userId) => set((state) => ({
        messages: Object.keys(state.messages).reduce((acc, channelId) => {
          acc[channelId] = state.messages[channelId].map(msg => {
            if (msg.id !== messageId) return msg;

            return {
              ...msg,
              reactions: msg.reactions?.map(r =>
                r.emoji === emoji
                  ? { ...r, users: r.users.filter(u => u !== userId) }
                  : r
              ).filter(r => r.users.length > 0)
            };
          });
          return acc;
        }, {} as { [channelId: string]: Message[] })
      })),

      // Message utilities
      getChannelMessages: (channelId: string) => {
        return get().messages[channelId] || [];
      },

      getMessageById: (messageId: string) => {
        const state = get();
        for (const channelId in state.messages) {
          const message = state.messages[channelId].find(msg => msg.id === messageId);
          if (message) return message;
        }
        return undefined;
      },

      // Typing indicators
      setTypingUser: (userId, userName, isTyping) => set((state) => {
        if (!state.currentChannel) return state;

        const channelId = state.currentChannel.id;
        const currentTypingUsers = state.typingUsers[channelId] || [];

        let newTypingUsers: TypingUser[];

        if (isTyping) {
          // Добавляем или обновляем пользователя
          const existingUserIndex = currentTypingUsers.findIndex(u => u.userId === userId);
          if (existingUserIndex >= 0) {
            newTypingUsers = currentTypingUsers.map((user, index) =>
              index === existingUserIndex
                ? { ...user, lastTypingTime: Date.now() }
                : user
            );
          } else {
            newTypingUsers = [...currentTypingUsers, {
              userId,
              userName,
              lastTypingTime: Date.now()
            }];
          }
        } else {
          // Удаляем пользователя
          newTypingUsers = currentTypingUsers.filter(u => u.userId !== userId);
        }

        return {
          typingUsers: {
            ...state.typingUsers,
            [channelId]: newTypingUsers
          }
        };
      }),

      getTypingUsers: (channelId: string) => {
        const state = get();
        const now = Date.now();
        const typingTimeout = 5000;

        const channelTypingUsers = state.typingUsers[channelId] || [];
        const validUsers = channelTypingUsers.filter(
          user => now - user.lastTypingTime < typingTimeout
        );

        // Обновляем state если есть просроченные пользователи
        if (validUsers.length !== channelTypingUsers.length) {
          set({
            typingUsers: {
              ...state.typingUsers,
              [channelId]: validUsers
            }
          });
        }

        return validUsers.map(user => user.userName);
      },

      clearExpiredTypingUsers: (channelId: string) => {
        const state = get();
        const now = Date.now();
        const typingTimeout = 5000;

        const channelTypingUsers = state.typingUsers[channelId] || [];
        const validUsers = channelTypingUsers.filter(
          user => now - user.lastTypingTime < typingTimeout
        );

        if (validUsers.length !== channelTypingUsers.length) {
          set({
            typingUsers: {
              ...state.typingUsers,
              [channelId]: validUsers
            }
          });
        }
      }
    }),
    {
      name: 'chat-store',
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        messages: state.messages,
        channels: state.channels,
        currentChannel: state.currentChannel
      })
    }
  )
);