import { create } from 'zustand';

interface VoiceChannelState {
  currentChannel: string | null;
  connectionState: 'disconnected' | 'connecting' | 'connected' | 'disconnecting' | 'error';
  isMuted: boolean;
  isDeafened: boolean;
  participants: string[];

  // Actions
  joinChannel: (channelId: string) => Promise<void>;
  leaveChannel: () => Promise<void>;
  toggleMute: () => void;
  toggleDeafen: () => void;
  setConnectionState: (state: VoiceChannelState['connectionState']) => void;
  setParticipants: (participants: string[]) => void;
}

export const useVoiceChannelStore = create<VoiceChannelState>((set, get) => ({
  // Initial state
  currentChannel: null,
  connectionState: 'disconnected',
  isMuted: false,
  isDeafened: false,
  participants: [],

  // Actions
  joinChannel: async (channelId: string) => {
    set({
      currentChannel: channelId,
      connectionState: 'connecting'
    });

    // Симуляция подключения к голосовому каналу
    await new Promise(resolve => setTimeout(resolve, 1000));

    set({
      connectionState: 'connected',
      participants: ['user1', 'user2', 'user3'] // Mock participants
    });
  },

  leaveChannel: async () => {
    set({ connectionState: 'disconnecting' });

    // Симуляция отключения
    await new Promise(resolve => setTimeout(resolve, 500));

    set({
      currentChannel: null,
      connectionState: 'disconnected',
      participants: [],
      isMuted: false,
      isDeafened: false
    });
  },

  toggleMute: () => {
    set((state) => ({ isMuted: !state.isMuted }));
  },

  toggleDeafen: () => {
    set((state) => ({ isDeafened: !state.isDeafened }));
  },

  setConnectionState: (state) => {
    set({ connectionState: state });
  },

  setParticipants: (participants) => {
    set({ participants });
  }
}));