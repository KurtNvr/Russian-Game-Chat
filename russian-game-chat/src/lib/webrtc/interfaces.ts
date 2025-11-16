// Типы для сигнальных сообщений WebRTC
export interface VoiceSignalingMessage {
  type: 'offer' | 'answer' | 'candidate' | 'user-joined' | 'user-left' | 'mute' | 'deafen' | 'error';
  data: any;
  from?: string;
  to?: string;
  channelId?: string;
  timestamp?: number;
}

// Состояние голосового канала
export interface VoiceChannelState {
  id: string;
  name: string;
  participants: VoiceParticipant[];
  userLimit?: number;
  isActive: boolean;
  createdAt: Date;
}

// Участник голосового канала
export interface VoiceParticipant {
  userId: string;
  username: string;
  isMuted: boolean;
  isDeafened: boolean;
  isSpeaking: boolean;
  stream?: MediaStream;
  joinedAt: Date;
  lastActive?: Date;
}

// Ошибка голосового соединения
export interface VoiceError {
  code: string;
  message: string;
  details?: any;
  timestamp: Date;
}

// Статистика соединения
export interface ConnectionStats {
  audioLevel: number;
  packetsLost: number;
  packetsSent: number;
  bytesSent: number;
  bytesReceived: number;
  rtt: number;
  jitter: number;
  latency: number;
}

export interface IVoiceSignaling {
  send(message: VoiceSignalingMessage): void;
  onMessage(callback: (message: VoiceSignalingMessage) => void): void;
  disconnect(): void;
}

export interface IMediaDeviceManager {
  getUserMedia(constraints: MediaStreamConstraints): Promise<MediaStream>;
  getAudioDevices(): Promise<MediaDeviceInfo[]>;
  getVideoDevices(): Promise<MediaDeviceInfo[]>;
  setAudioOutput(deviceId: string): Promise<void>;
  setAudioInput(deviceId: string): Promise<void>;
  setVideoInput(deviceId: string): Promise<void>;
  getSupportedConstraints(): MediaTrackSupportedConstraints;
}

export interface IVoiceConnection {
  connect(): Promise<void>;
  disconnect(): void;
  addIceCandidate(candidate: RTCIceCandidate): void;
  setRemoteDescription(description: RTCSessionDescription): void;
  createOffer(): Promise<RTCSessionDescription>;
  createAnswer(): Promise<RTCSessionDescription>;
  getStats(): Promise<RTCStatsReport>;
  isConnected(): boolean;
  getConnectionState(): RTCPeerConnectionState;
  getIceConnectionState(): RTCIceConnectionState;
}

export interface IVoiceChannelManager {
  joinChannel(channelId: string): Promise<void>;
  leaveChannel(): void;
  getChannelState(channelId: string): VoiceChannelState | null;
  getParticipants(): VoiceParticipant[];
  muteUser(userId: string): void;
  deafenUser(userId: string): void;
  kickUser(userId: string): void;
  setUserSpeaking(userId: string, speaking: boolean): void;
}

// Интерфейс для управления голосовыми эффектами
export interface IVoiceEffects {
  enableNoiseSuppression(enabled: boolean): void;
  enableEchoCancellation(enabled: boolean): void;
  enableAutoGainControl(enabled: boolean): void;
  setVoiceVolume(volume: number): void;
  setOutputVolume(volume: number): void;
  enableVoiceActivation(enabled: boolean): void;
  setVoiceActivationThreshold(threshold: number): void;
  enablePushToTalk(enabled: boolean): void;
  setPushToTalkKey(key: string): void;
}

// Интерфейс для записи голоса
export interface IVoiceRecorder {
  startRecording(): Promise<void>;
  stopRecording(): Promise<Blob>;
  pauseRecording(): void;
  resumeRecording(): void;
  getRecordingState(): 'inactive' | 'recording' | 'paused';
  getRecordingTime(): number;
}

// Интерфейс для видеозвонков
export interface IVideoCallManager {
  startVideoCall(userId: string): Promise<void>;
  acceptVideoCall(callId: string): Promise<void>;
  endVideoCall(): Promise<void>;
  toggleVideo(enabled: boolean): void;
  toggleAudio(enabled: boolean): void;
  shareScreen(): Promise<void>;
  stopScreenShare(): void;
  getVideoStreams(): Map<string, MediaStream>;
  getScreenStream(): MediaStream | null;
}

// Интерфейс для управления качеством
export interface IQualityManager {
  setVideoQuality(quality: 'low' | 'medium' | 'high' | 'hd'): void;
  setAudioQuality(quality: 'low' | 'medium' | 'high'): void;
  setBitrate(bitrate: number): void;
  setFrameRate(frameRate: number): void;
  enableAdaptiveQuality(enabled: boolean): void;
  getNetworkConditions(): ConnectionStats;
}

// События голосовой системы
export interface VoiceEvents {
  'user-joined': (participant: VoiceParticipant) => void;
  'user-left': (userId: string) => void;
  'user-muted': (userId: string, muted: boolean) => void;
  'user-deafened': (userId: string, deafened: boolean) => void;
  'user-speaking': (userId: string, speaking: boolean) => void;
  'stream-added': (userId: string, stream: MediaStream) => void;
  'stream-removed': (userId: string) => void;
  'connection-state-changed': (state: RTCPeerConnectionState) => void;
  'ice-connection-state-changed': (state: RTCIceConnectionState) => void;
  'error': (error: VoiceError) => void;
  'channel-joined': (channelId: string) => void;
  'channel-left': (channelId: string) => void;
}

// Конфигурация WebRTC
export interface WebRTCConfig {
  iceServers: RTCIceServer[];
  iceTransportPolicy?: RTCIceTransportPolicy;
  bundlePolicy?: RTCBundlePolicy;
  rtcpMuxPolicy?: RTCRtcpMuxPolicy;
  iceCandidatePoolSize?: number;
  sdpSemantics?: 'plan-b' | 'unified-plan';
}

// Настройки медиа
export interface MediaConstraints {
  audio: {
    echoCancellation: boolean;
    noiseSuppression: boolean;
    autoGainControl: boolean;
    channelCount: number;
    sampleRate: number;
    sampleSize: number;
    latency: number;
  };
  video: {
    width: number;
    height: number;
    frameRate: number;
    aspectRatio: number;
  };
}

// Утилитарные типы
export type EventListener<T = any> = (data: T) => void;
export type Unsubscribe = () => void;