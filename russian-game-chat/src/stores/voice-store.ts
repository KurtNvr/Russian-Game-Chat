import { create } from 'zustand';
import { VoiceService } from '@/lib/webrtc/VoiceService';
import { VoiceChannel, VoiceConnectionState, VoiceParticipant } from '@/types/voice';

interface VoiceState {
  // Services
  voiceService: VoiceService | null;
  
  // State
  currentChannel: VoiceChannel | null;
  participants: VoiceParticipant[];
  connectionState: VoiceConnectionState;
  isMuted: boolean;
  isDeafened: boolean;
  isSpeaking: boolean;
  
  // Media streams
  localStream: MediaStream | null;
  remoteStreams: Map<string, MediaStream>;
  
  // Actions
  initialize: (userId: string) => Promise<void>;
  joinChannel: (channelId: string, channelData?: Partial<VoiceChannel>) => Promise<void>;
  leaveChannel: () => Promise<void>;
  toggleMute: () => Promise<void>;
  toggleDeafen: () => Promise<void>;
  setMuted: (muted: boolean) => Promise<void>;
  setDeafen: (deafen: boolean) => Promise<void>;
  destroy: () => void;
}

export const useVoiceStore = create<VoiceState>((set, get) => ({
  // Initial state
  voiceService: null,
  currentChannel: null,
  participants: [],
  connectionState: 'disconnected',
  isMuted: false,
  isDeafened: false,
  isSpeaking: false,
  localStream: null,
  remoteStreams: new Map(),

  // Actions
  initialize: async (userId: string) => {
    try {
      console.log('🎧 Initializing voice service for user:', userId);

      const voiceService = VoiceService.getInstance();

      // Set up event listeners
      voiceService.on('local-stream', (stream: MediaStream) => {
        set({ localStream: stream });
        console.log('🎧 Local stream available');
      });

      voiceService.on('remote-stream', (userId: string, stream: MediaStream) => {
        set((state) => {
          const newRemoteStreams = new Map(state.remoteStreams);
          newRemoteStreams.set(userId, stream);
          return { remoteStreams: newRemoteStreams };
        });
        console.log(`🎧 Remote stream from user: ${userId}`);
      });

      voiceService.on('stream-removed', (userId: string) => {
        set((state) => {
          const newRemoteStreams = new Map(state.remoteStreams);
          const stream = newRemoteStreams.get(userId);
          if (stream) {
            stream.getTracks().forEach(track => track.stop());
          }
          newRemoteStreams.delete(userId);
          return { remoteStreams: newRemoteStreams };
        });
        console.log(`🎧 Remote stream removed for user: ${userId}`);
      });

      voiceService.on('user-joined', (userId: string, username: string) => {
        set((state) => ({
          participants: [
            ...state.participants,
            {
              userId,
              username,
              isMuted: false,
              isDeafened: false,
              isSpeaking: false,
              joinedAt: new Date().toISOString()
            }
          ]
        }));
        console.log(`🎧 User joined: ${username} (${userId})`);
      });

      voiceService.on('user-left', (userId: string) => {
        set((state) => ({
          participants: state.participants.filter(p => p.userId !== userId)
        }));

        // Also remove their stream
        get().removeRemoteStream(userId);

        console.log(`🎧 User left: ${userId}`);
      });

      voiceService.on('user-status', (userId: string, status: any) => {
        set((state) => ({
          participants: state.participants.map(participant =>
            participant.userId === userId
              ? { ...participant, ...status }
              : participant
          )
        }));
        console.log(`🎧 User status updated: ${userId}`, status);
      });

      voiceService.on('connection-state', (state: string) => {
        const connectionState = state as VoiceConnectionState;
        set({ connectionState });
        console.log(`🎧 Connection state: ${connectionState}`);
      });

      voiceService.on('error', (error: Error) => {
        console.error('🎧 Voice service error:', error);
        set({ connectionState: 'error' });
      });

      await voiceService.initialize(userId);

      set({ voiceService });
      console.log('✅ Voice service initialized successfully');

    } catch (error) {
      console.error('❌ Failed to initialize voice service:', error);
      set({ connectionState: 'error' });
      throw error;
    }
  },

  joinChannel: async (channelId: string, channelData?: Partial<VoiceChannel>) => {
    const { voiceService } = get();

    if (!voiceService) {
      throw new Error('Voice service not initialized');
    }

    set({ connectionState: 'connecting' });

    try {
      // Create channel object
      const channel: VoiceChannel = {
        id: channelId,
        name: channelData?.name || 'Voice Channel',
        description: channelData?.description,
        serverId: channelData?.serverId || 'default',
        userLimit: channelData?.userLimit,
        participantCount: 0,
        createdAt: new Date().toISOString(),
        ...channelData
      };

      await voiceService.joinChannel(channelId);

      set({
        currentChannel: channel,
        connectionState: 'connected'
      });

      console.log(`✅ Successfully joined voice channel: ${channelId}`);

    } catch (error) {
      console.error('❌ Failed to join voice channel:', error);
      set({ connectionState: 'error' });
      throw error;
    }
  },

  leaveChannel: async () => {
    const { voiceService, currentChannel } = get();

    if (!voiceService || !currentChannel) {
      return;
    }

    set({ connectionState: 'disconnecting' });

    try {
      await voiceService.leaveChannel();

      // Clean up state
      set({
        currentChannel: null,
        connectionState: 'disconnected',
        isMuted: false,
        isDeafened: false,
        isSpeaking: false,
        participants: [],
        localStream: null
      });

      // Clean up remote streams
      const { remoteStreams } = get();
      remoteStreams.forEach(stream => {
        stream.getTracks().forEach(track => track.stop());
      });
      set({ remoteStreams: new Map() });

      console.log('✅ Successfully left voice channel');

    } catch (error) {
      console.error('❌ Failed to leave voice channel:', error);
      set({ connectionState: 'error' });
      throw error;
    }
  },

  toggleMute: async () => {
    const { voiceService, isMuted } = get();

    if (!voiceService) return;

    try {
      const newMuted = await voiceService.toggleMute();
      set({ isMuted: newMuted });
      console.log(`🎤 ${newMuted ? 'Muted' : 'Unmuted'}`);
    } catch (error) {
      console.error('❌ Failed to toggle mute:', error);
      throw error;
    }
  },

  toggleDeafen: async () => {
    const { voiceService, isDeafened } = get();

    if (!voiceService) return;

    try {
      const newDeafened = await voiceService.toggleDeafen();
      set({
        isDeafened: newDeafened,
        // Auto-mute when deafening
        isMuted: newDeafened ? true : get().isMuted
      });
      console.log(`🔇 ${newDeafened ? 'Deafened' : 'Undeafened'}`);
    } catch (error) {
      console.error('❌ Failed to toggle deafen:', error);
      throw error;
    }
  },

  setMuted: async (muted: boolean) => {
    const { voiceService, isMuted } = get();

    if (!voiceService || isMuted === muted) return;

    try {
      // Toggle until we get the desired state
      if (isMuted !== muted) {
        await get().toggleMute();
      }
    } catch (error) {
      console.error('❌ Failed to set mute state:', error);
      throw error;
    }
  },

  setDeafen: async (deafen: boolean) => {
    const { voiceService, isDeafened } = get();

    if (!voiceService || isDeafened === deafen) return;

    try {
      // Toggle until we get the desired state
      if (isDeafened !== deafen) {
        await get().toggleDeafen();
      }
    } catch (error) {
      console.error('❌ Failed to set deafen state:', error);
      throw error;
    }
  },

  destroy: () => {
    const { voiceService } = get();
    voiceService?.disconnect();

    set({
      voiceService: null,
      currentChannel: null,
      participants: [],
      connectionState: 'disconnected',
      isMuted: false,
      isDeafened: false,
      isSpeaking: false,
      localStream: null,
      remoteStreams: new Map()
    });

    console.log('🗑️ Voice service destroyed');
  }
}));

// Helper function to remove remote stream
function removeRemoteStream(userId: string) {
  const { remoteStreams } = useVoiceStore.getState();
  const newRemoteStreams = new Map(remoteStreams);
  const stream = newRemoteStreams.get(userId);
  if (stream) {
    stream.getTracks().forEach(track => track.stop());
  }
  newRemoteStreams.delete(userId);
  useVoiceStore.setState({ remoteStreams: newRemoteStreams });
}