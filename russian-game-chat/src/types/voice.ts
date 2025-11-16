export interface VoiceChannel {
  id: string;
  name: string;
  description?: string;
  serverId: string;
  userLimit?: number;
  createdAt: string;
  participantCount: number;
}

export interface VoiceSession {
  id: string;
  user: {
    id: string;
    username: string;
    avatarUrl?: string;
  };
  channelId: string;
  joinedAt: string;
  leftAt?: string;
  active: boolean;
}

export interface VoiceParticipant {
  userId: string;
  username: string;
  avatarUrl?: string;
  isMuted: boolean;
  isDeafened: boolean;
  isSpeaking: boolean;
  joinedAt: string;
}

export type VoiceConnectionState =
  | 'disconnected'
  | 'connecting'
  | 'connected'
  | 'disconnecting'
  | 'error';

export interface VoiceSignalingMessage {
  type: 'offer' | 'answer' | 'ice-candidate' | 'join' | 'leave' | 'mute' | 'deafen' | 'speaking' | 'user-joined' | 'user-left' | 'user-status' | 'error';
  from: string;
  to?: string;
  channelId?: string;
  payload?: any;
  timestamp: number;
}

export interface VoiceSettings {
  inputDevice: string;
  outputDevice: string;
  inputVolume: number;
  outputVolume: number;
  noiseSuppression: boolean;
  echoCancellation: boolean;
  autoGainControl: boolean;
}

export interface VoiceError {
  code: string;
  message: string;
  details?: any;
}