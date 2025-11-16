import { IVoiceSignaling, VoiceSignalingMessage } from './interfaces';

// Типы для видеозвонков
export interface VideoStream {
  id: string;
  userId: string;
  stream: MediaStream;
  isMuted: boolean;
  isSpeaking: boolean;
  audioLevel: number;
  isVideoEnabled: boolean;
  videoTrack?: MediaStreamTrack;
  audioTrack?: MediaStreamTrack;
}

export interface VideoCall {
  id: string;
  participants: string[];
  initiator: string;
  isGroupCall: boolean;
  startedAt: Date;
  endedAt?: Date;
  duration?: number;
}

// Создаем отдельный тип для видеосообщений
export interface VideoSignalingMessage {
  type: 'video-call-request' | 'video-offer' | 'video-answer' | 'video-ice-candidate' |
        'video-call-end' | 'video-toggle' | 'video-mute' | 'video-deafen';
  from?: string;
  to?: string;
  data: any;
  timestamp?: number;
  channelId?: string;
}

export class VideoCallService {
  private peerConnections: Map<string, RTCPeerConnection> = new Map();
  private videoStreams: Map<string, VideoStream> = new Map();
  private localVideoStream: MediaStream | null = null;
  private currentCall: VideoCall | null = null;
  private signaling: IVoiceSignaling;

  constructor(signaling: IVoiceSignaling) {
    this.signaling = signaling;
    this.setupSignalingHandlers();
  }

  async startVideoCall(userId: string, isGroupCall = false): Promise<void> {
    // Запрашиваем разрешение на камеру и микрофон
    this.localVideoStream = await navigator.mediaDevices.getUserMedia({
      video: {
        width: { ideal: 1280 },
        height: { ideal: 720 },
        frameRate: { ideal: 30 }
      },
      audio: {
        echoCancellation: true,
        noiseSuppression: true
      }
    });

    // Создаем видеозвонок
    this.currentCall = {
      id: `call_${Date.now()}`,
      participants: [userId],
      initiator: 'current-user', // Будет заменено на реальный ID
      isGroupCall,
      startedAt: new Date()
    };

    // Отправляем запрос на видеозвонок через общий signaling
    const message: VoiceSignalingMessage = {
      type: 'offer', // Используем существующий тип
      from: 'current-user',
      to: userId,
      data: {
        callType: 'video',
        callId: this.currentCall.id,
        isGroupCall,
        action: 'call-request'
      },
      timestamp: Date.now()
    };

    this.signaling.send(message);

    // Показываем локальное видео
    this.emitLocalVideoStream(this.localVideoStream);
  }

  async acceptVideoCall(callId: string): Promise<void> {
    if (!this.localVideoStream) {
      this.localVideoStream = await navigator.mediaDevices.getUserMedia({
        video: true,
        audio: true
      });
    }

    // Подключаемся к существующему звонку
    const peerConnection = this.createPeerConnection();
    this.peerConnections.set(callId, peerConnection);

    // Добавляем локальные треки
    this.localVideoStream.getTracks().forEach(track => {
      peerConnection.addTrack(track, this.localVideoStream!);
    });

    // Создаем и отправляем offer
    const offer = await peerConnection.createOffer();
    await peerConnection.setLocalDescription(offer);

    const message: VoiceSignalingMessage = {
      type: 'offer',
      from: 'current-user',
      to: 'initiator',
      data: {
        callType: 'video',
        callId: callId,
        sdp: offer,
        action: 'video-offer'
      },
      timestamp: Date.now()
    };

    this.signaling.send(message);
  }

  async toggleVideo(enabled: boolean): Promise<void> {
    if (!this.localVideoStream) return;

    const videoTrack = this.localVideoStream.getVideoTracks()[0];
    if (videoTrack) {
      videoTrack.enabled = enabled;

      // Уведомляем других участников
      const message: VoiceSignalingMessage = {
        type: 'mute', // Используем существующий тип
        from: 'current-user',
        data: {
          callType: 'video',
          action: 'video-toggle',
          enabled
        },
        timestamp: Date.now()
      };

      this.signaling.send(message);
    }
  }

  async toggleAudio(enabled: boolean): Promise<void> {
    if (!this.localVideoStream) return;

    const audioTrack = this.localVideoStream.getAudioTracks()[0];
    if (audioTrack) {
      audioTrack.enabled = enabled;

      // Уведомляем других участников
      const message: VoiceSignalingMessage = {
        type: 'mute',
        from: 'current-user',
        data: {
          callType: 'video',
          action: 'audio-toggle',
          muted: !enabled
        },
        timestamp: Date.now()
      };

      this.signaling.send(message);
    }
  }

  async endCall(): Promise<void> {
    // Завершаем все соединения
    this.peerConnections.forEach(pc => pc.close());
    this.peerConnections.clear();

    // Останавливаем локальные треки
    this.localVideoStream?.getTracks().forEach(track => track.stop());
    this.localVideoStream = null;

    // Уведомляем участников
    if (this.currentCall) {
      const message: VoiceSignalingMessage = {
        type: 'user-left',
        from: 'current-user',
        data: {
          callType: 'video',
          action: 'call-end',
          callId: this.currentCall.id
        },
        timestamp: Date.now()
      };

      this.signaling.send(message);
    }

    this.currentCall = null;
    this.videoStreams.clear();

    // Эмитим события очистки
    this.emitCallEnded();
  }

  private createPeerConnection(): RTCPeerConnection {
    const pc = new RTCPeerConnection({
      iceServers: [
        { urls: 'stun:stun.l.google.com:19302' },
        { urls: 'stun:global.stun.twilio.com:3478' }
      ]
    });

    pc.onicecandidate = (event) => {
      if (event.candidate) {
        const message: VoiceSignalingMessage = {
          type: 'candidate',
          from: 'current-user',
          to: 'remote-user',
          data: {
            callType: 'video',
            action: 'ice-candidate',
            candidate: event.candidate
          },
          timestamp: Date.now()
        };

        this.signaling.send(message);
      }
    };

    pc.ontrack = (event) => {
      const stream = event.streams[0];
      this.handleRemoteStream(stream, 'remote-user');
    };

    pc.onconnectionstatechange = () => {
      console.log('Peer connection state:', pc.connectionState);
      if (pc.connectionState === 'connected') {
        this.emitCallConnected();
      }
    };

    return pc;
  }

  private handleRemoteStream(stream: MediaStream, userId: string): void {
    const videoStream: VideoStream = {
      id: `video_${userId}`,
      userId,
      stream,
      isMuted: false,
      isSpeaking: false,
      audioLevel: 0,
      isVideoEnabled: true,
      videoTrack: stream.getVideoTracks()[0],
      audioTrack: stream.getAudioTracks()[0]
    };

    this.videoStreams.set(userId, videoStream);
    this.emitRemoteVideoStream(videoStream);
  }

  private setupSignalingHandlers(): void {
    this.signaling.onMessage((message: VoiceSignalingMessage) => {
      if (this.isVideoMessage(message)) {
        this.handleVideoSignaling(message);
      }
    });
  }

  private async handleVideoSignaling(message: VoiceSignalingMessage): Promise<void> {
    const data = message.data || {};

    switch (data.action) {
      case 'call-request':
        this.emitIncomingCall(message.from!, data.callId);
        break;

      case 'video-offer':
        await this.handleVideoOffer(message);
        break;

      case 'answer':
        await this.handleVideoAnswer(message);
        break;

      case 'ice-candidate':
        await this.handleVideoIceCandidate(message);
        break;

      case 'call-end':
        this.endCall();
        break;

      case 'video-toggle':
        this.handleRemoteVideoToggle(message.from!, data.enabled);
        break;

      case 'audio-toggle':
        this.handleRemoteAudioToggle(message.from!, data.muted);
        break;
    }
  }

  private async handleVideoOffer(message: VoiceSignalingMessage): Promise<void> {
    const pc = this.createPeerConnection();
    await pc.setRemoteDescription(message.data.sdp);

    const answer = await pc.createAnswer();
    await pc.setLocalDescription(answer);

    const response: VoiceSignalingMessage = {
      type: 'answer',
      from: 'current-user',
      to: message.from,
      data: {
        callType: 'video',
        action: 'answer',
        sdp: answer
      },
      timestamp: Date.now()
    };

    this.signaling.send(response);
  }

  private async handleVideoAnswer(message: VoiceSignalingMessage): Promise<void> {
    const pc = this.peerConnections.get(this.currentCall?.id || '');
    if (pc) {
      await pc.setRemoteDescription(message.data.sdp);
    }
  }

  private async handleVideoIceCandidate(message: VoiceSignalingMessage): Promise<void> {
    const pc = this.peerConnections.get(this.currentCall?.id || '');
    if (pc) {
      await pc.addIceCandidate(message.data.candidate);
    }
  }

  private handleRemoteVideoToggle(userId: string, enabled: boolean): void {
    const videoStream = this.videoStreams.get(userId);
    if (videoStream && videoStream.videoTrack) {
      videoStream.videoTrack.enabled = enabled;
      videoStream.isVideoEnabled = enabled;
      this.emitRemoteVideoUpdated(videoStream);
    }
  }

  private handleRemoteAudioToggle(userId: string, muted: boolean): void {
    const videoStream = this.videoStreams.get(userId);
    if (videoStream && videoStream.audioTrack) {
      videoStream.audioTrack.enabled = !muted;
      videoStream.isMuted = muted;
      this.emitRemoteVideoUpdated(videoStream);
    }
  }

  private isVideoMessage(message: VoiceSignalingMessage): boolean {
    const data = message.data || {};
    return data.callType === 'video';
  }

  // Event emitters
  private emitLocalVideoStream(stream: MediaStream): void {
    window.dispatchEvent(new CustomEvent('video:localstream', { detail: { stream } }));
  }

  private emitRemoteVideoStream(stream: VideoStream): void {
    window.dispatchEvent(new CustomEvent('video:remotestream', { detail: { stream } }));
  }

  private emitRemoteVideoUpdated(stream: VideoStream): void {
    window.dispatchEvent(new CustomEvent('video:remoteupdated', { detail: { stream } }));
  }

  private emitIncomingCall(from: string, callId: string): void {
    window.dispatchEvent(new CustomEvent('video:incomingcall', {
      detail: { from, callId }
    }));
  }

  private emitCallConnected(): void {
    window.dispatchEvent(new CustomEvent('video:callconnected'));
  }

  private emitCallEnded(): void {
    window.dispatchEvent(new CustomEvent('video:callended'));
  }

  getCurrentCall(): VideoCall | null {
    return this.currentCall;
  }

  getVideoStreams(): VideoStream[] {
    return Array.from(this.videoStreams.values());
  }

  getLocalVideoStream(): MediaStream | null {
    return this.localVideoStream;
  }

  isInCall(): boolean {
    return this.currentCall !== null;
  }

  // Очистка ресурсов
  destroy(): void {
    this.endCall();
    this.videoStreams.clear();
    this.peerConnections.clear();
  }
}