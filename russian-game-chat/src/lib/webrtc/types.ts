// src/lib/webrtc/types.ts
export interface VoiceParticipant {
  userId: string;
  username: string;
  isMuted: boolean;
  isDeafened: boolean;
  isSpeaking: boolean;
  stream?: MediaStream;
}

export interface VoiceChannel {
  id: string;
  name: string;
  participants: VoiceParticipant[];
  isActive: boolean;
}

export interface VoiceError extends Error {
  code: VoiceErrorCode;
  details?: any;
}

export type VoiceErrorCode =
  | 'permission_denied'
  | 'device_not_found'
  | 'device_in_use'
  | 'connection_failed'
  | 'signaling_error'
  | 'ice_failed'
  | 'unknown_error'
  | 'initialization_error'
  | 'video_call_error';

export interface WebRTCSignalingMessage {
  type: 'offer' | 'answer' | 'candidate' | 'ready';
  data: any;
  target: string;
  channelId: string;
}

export interface VoiceCallOptions {
  audioConstraints?: MediaTrackConstraints;
  videoConstraints?: MediaTrackConstraints;
  iceServers?: RTCIceServer[];
}

export interface VideoCall {
  id: string;
  participants: string[];
  initiator: string;
  isActive: boolean;
  hasVideo: boolean;
  startTime: Date;
}

export interface VideoStream {
  userId: string;
  stream: MediaStream;
  isVideoEnabled: boolean;
  isAudioEnabled: boolean;
}

export class VoiceError extends Error {
  constructor(public code: VoiceErrorCode, message: string) {
    super(message);
    this.name = 'VoiceError';
  }
}