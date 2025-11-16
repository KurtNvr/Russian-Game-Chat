import { EventEmitter } from 'events';
import { MediaDeviceManager } from './MediaDeviceManager';
import { VoiceSignalingAdapter, VoiceSignalingMessage } from './VoiceSignalingAdapter';
import { VoiceParticipant, VoiceError } from './types';

export class VoiceChannelService extends EventEmitter {
  private deviceManager: MediaDeviceManager;
  private signaling: VoiceSignalingAdapter;
  private localStream: MediaStream | null = null;
  private remoteStreams: Map<string, MediaStream> = new Map();
  private connections: Map<string, RTCPeerConnection> = new Map();
  private currentChannelId: string | null = null;
  private isMuted: boolean = false;
  private isDeafened: boolean = false;
  private userId: string = 'user-' + Date.now(); // Временный ID
  private videoStream: MediaStream | null = null;
  private isVideoEnabled: boolean = false;
  private isAudioInCallEnabled: boolean = true;

  constructor(signaling: VoiceSignalingAdapter) {
    super();
    this.deviceManager = MediaDeviceManager.getInstance();
    this.signaling = signaling;
    this.setupSignalingHandlers();
  }

  private setupSignalingHandlers(): void {
    this.signaling.onMessage((message: VoiceSignalingMessage) => {
      console.log('🎧 Voice service received:', message.type);

      switch (message.type) {
        case 'user-joined':
          this.handleUserJoined(message);
          break;
        case 'user-left':
          this.handleUserLeft(message);
          break;
        case 'offer':
          this.handleOffer(message);
          break;
        case 'answer':
          this.handleAnswer(message);
          break;
        case 'ice-candidate':
          this.handleICECandidate(message);
          break;
        case 'mute':
          this.handleUserMuted(message);
          break;
        case 'deafen':
          this.handleUserDeafened(message);
          break;
        case 'speaking':
          this.handleUserSpeaking(message);
          break;
        case 'channel-users':
          this.handleChannelUsers(message);
          break;
        case 'error':
          this.handleError(message);
          break;
      }
    });
  }

  // Инициализация сервиса
  async initialize(): Promise<void> {
    try {
      console.log('🎧 Initializing VoiceChannelService...');

      // Проверяем доступность медиаустройств
      await this.deviceManager.getDevices();

      // Подключаем сигналинг
      await this.signaling.connect();

      console.log('✅ VoiceChannelService initialized');
      this.emit('initialized');
    } catch (error) {
      console.error('❌ VoiceChannelService initialization failed:', error);
      const errorMessage = error instanceof Error ? error.message : 'Unknown initialization error';
      this.emit('error', new VoiceError(
        'initialization_error',
        `Failed to initialize voice service: ${errorMessage}`
      ));
      throw error;
    }
  }

  // Подключение к голосовому каналу
  async joinChannel(channelId: string): Promise<void> {
    try {
      console.log(`🎧 Joining channel: ${channelId}`);

      // Получаем аудиопоток
      this.localStream = await this.deviceManager.getAudioStream();

      this.currentChannelId = channelId;

      // Отправляем сообщение о подключении
      this.signaling.send({
        type: 'join',
        from: this.userId,
        channelId: channelId,
        timestamp: Date.now()
      });

      this.emit('joined', { channelId, stream: this.localStream });
      console.log(`✅ Joined channel: ${channelId}`);
    } catch (error) {
      console.error(`❌ Failed to join channel ${channelId}:`, error);
      const errorMessage = error instanceof Error ? error.message : 'Unknown connection error';
      this.emit('error', new VoiceError(
        'connection_failed',
        `Failed to join channel: ${errorMessage}`
      ));
      throw error;
    }
  }

  // Отключение от канала
  async leaveChannel(): Promise<void> {
    try {
      if (!this.currentChannelId) return;

      console.log(`🎧 Leaving channel: ${this.currentChannelId}`);

      // Отправляем сообщение об отключении
      this.signaling.send({
        type: 'leave',
        from: this.userId,
        channelId: this.currentChannelId,
        timestamp: Date.now()
      });

      // Останавливаем локальный поток
      if (this.localStream) {
        this.deviceManager.stopAudioStream();
        this.localStream = null;
      }

      // Останавливаем видеопоток если есть
      if (this.videoStream) {
        this.videoStream.getTracks().forEach(track => track.stop());
        this.videoStream = null;
      }

      // Закрываем все соединения
      this.connections.forEach((connection, userId) => {
        connection.close();
        this.connections.delete(userId);
        this.remoteStreams.delete(userId);
      });

      const channelId = this.currentChannelId;
      this.currentChannelId = null;

      this.emit('left', { channelId });
      console.log(`✅ Left channel: ${channelId}`);
    } catch (error) {
      console.error('❌ Error leaving channel:', error);
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      this.emit('error', new VoiceError(
        'unknown_error',
        `Error leaving channel: ${errorMessage}`
      ));
    }
  }

  // Управление микрофоном
  toggleMute(): void {
    if (!this.localStream) return;

    this.isMuted = !this.isMuted;
    const audioTracks = this.localStream.getAudioTracks();
    audioTracks.forEach(track => {
      track.enabled = !this.isMuted;
    });

    // Отправляем состояние микрофона
    this.signaling.send({
      type: 'mute',
      from: this.userId,
      channelId: this.currentChannelId!,
      payload: { muted: this.isMuted },
      timestamp: Date.now()
    });

    this.emit('muteToggled', { isMuted: this.isMuted });
  }

  // Управление звуком
  toggleDeafen(): void {
    this.isDeafened = !this.isDeafened;

    // Отправляем состояние звука
    this.signaling.send({
      type: 'deafen',
      from: this.userId,
      channelId: this.currentChannelId!,
      payload: { deafened: this.isDeafened },
      timestamp: Date.now()
    });

    this.emit('deafenToggled', { isDeafened: this.isDeafened });
  }

  // Управление видео в видеозвонке
  toggleVideo(enabled: boolean): void {
    this.isVideoEnabled = enabled;

    if (this.videoStream) {
      const videoTracks = this.videoStream.getVideoTracks();
      videoTracks.forEach(track => {
        track.enabled = enabled;
      });
    }

    // Отправляем состояние видео
    this.signaling.send({
      type: 'video-toggle',
      from: this.userId,
      channelId: this.currentChannelId!,
      payload: { videoEnabled: enabled },
      timestamp: Date.now()
    });

    this.emit('videoToggled', { enabled });
    console.log(`📹 Video ${enabled ? 'enabled' : 'disabled'}`);
  }

  // Управление аудио в видеозвонке
  toggleAudioInCall(enabled: boolean): void {
    this.isAudioInCallEnabled = enabled;

    if (this.videoStream) {
      const audioTracks = this.videoStream.getAudioTracks();
      audioTracks.forEach(track => {
        track.enabled = enabled;
      });
    }

    // Также управляем основным аудиопотоком если нужно
    if (this.localStream) {
      const audioTracks = this.localStream.getAudioTracks();
      audioTracks.forEach(track => {
        track.enabled = enabled;
      });
    }

    // Отправляем состояние аудио в звонке
    this.signaling.send({
      type: 'audio-call-toggle',
      from: this.userId,
      channelId: this.currentChannelId!,
      payload: { audioEnabled: enabled },
      timestamp: Date.now()
    });

    this.emit('audioInCallToggled', { enabled });
    console.log(`🎤 Audio in call ${enabled ? 'enabled' : 'disabled'}`);
  }

  // Получение видеопотока для видеозвонка
  async getVideoStream(): Promise<MediaStream> {
    try {
      if (this.videoStream) {
        return this.videoStream;
      }

      this.videoStream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: 1280 },
          height: { ideal: 720 },
          frameRate: { ideal: 30 }
        },
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true
        }
      });

      // Изначально выключаем видео если нужно
      if (!this.isVideoEnabled) {
        const videoTracks = this.videoStream.getVideoTracks();
        videoTracks.forEach(track => {
          track.enabled = false;
        });
      }

      return this.videoStream;
    } catch (error) {
      console.error('❌ Failed to get video stream:', error);
      throw new Error('Не удалось получить доступ к камере');
    }
  }

  // Обработчики сообщений
  private async handleOffer(message: VoiceSignalingMessage): Promise<void> {
    try {
      console.log(`📡 Handling offer from: ${message.from}`);

      const connection = this.createPeerConnection(message.from);

      await connection.setRemoteDescription(new RTCSessionDescription(message.payload));
      const answer = await connection.createAnswer();
      await connection.setLocalDescription(answer);

      // Отправляем ответ
      this.signaling.send({
        type: 'answer',
        from: this.userId,
        to: message.from,
        channelId: message.channelId,
        payload: answer,
        timestamp: Date.now()
      });

    } catch (error) {
      console.error('❌ Error handling offer:', error);
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      this.emit('error', new VoiceError(
        'connection_failed',
        `Failed to handle offer: ${errorMessage}`
      ));
    }
  }

  private async handleAnswer(message: VoiceSignalingMessage): Promise<void> {
    try {
      console.log(`📡 Handling answer from: ${message.from}`);

      const connection = this.connections.get(message.from);
      if (connection) {
        await connection.setRemoteDescription(new RTCSessionDescription(message.payload));
      }
    } catch (error) {
      console.error('❌ Error handling answer:', error);
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      this.emit('error', new VoiceError(
        'connection_failed',
        `Failed to handle answer: ${errorMessage}`
      ));
    }
  }

  private async handleICECandidate(message: VoiceSignalingMessage): Promise<void> {
    try {
      const connection = this.connections.get(message.from);
      if (connection) {
        await connection.addIceCandidate(new RTCIceCandidate(message.payload.candidate));
      }
    } catch (error) {
      console.error('❌ Error handling ICE candidate:', error);
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      this.emit('error', new VoiceError(
        'connection_failed',
        `Failed to handle ICE candidate: ${errorMessage}`
      ));
    }
  }

  private handleUserJoined(message: VoiceSignalingMessage): void {
    console.log(`👤 User joined: ${message.from}`);
    this.emit('userJoined', {
      userId: message.from,
      username: `User-${message.from!.slice(-4)}`
    });
  }

  private handleUserLeft(message: VoiceSignalingMessage): void {
    console.log(`👤 User left: ${message.from}`);

    this.remoteStreams.delete(message.from!);
    this.connections.delete(message.from!);

    this.emit('userLeft', {
      userId: message.from,
      username: `User-${message.from!.slice(-4)}`
    });
  }

  private handleUserMuted(message: VoiceSignalingMessage): void {
    this.emit('userMuted', {
      userId: message.from,
      muted: message.payload.muted
    });
  }

  private handleUserDeafened(message: VoiceSignalingMessage): void {
    this.emit('userDeafened', {
      userId: message.from,
      deafened: message.payload.deafened
    });
  }

  private handleUserSpeaking(message: VoiceSignalingMessage): void {
    this.emit('userSpeaking', {
      userId: message.from,
      speaking: message.payload.speaking
    });
  }

  private handleChannelUsers(message: VoiceSignalingMessage): void {
    console.log('👥 Channel users updated:', message.payload?.participants);

    // Преобразуем данные в формат VoiceParticipant
    const participants: VoiceParticipant[] = (message.payload?.participants || []).map((p: any) => ({
      userId: p.userId,
      username: p.username || `User-${p.userId.slice(-4)}`,
      isMuted: p.isMuted || false,
      isDeafened: p.isDeafened || false,
      isSpeaking: p.isSpeaking || false
    }));

    this.emit('participantsChanged', { participants });
  }

  private handleError(message: VoiceSignalingMessage): void {
    this.emit('error', new VoiceError(
      'signaling_error',
      message.payload.error || 'Voice signaling error'
    ));
  }

  // Создание PeerConnection
  private createPeerConnection(userId: string): RTCPeerConnection {
    const configuration: RTCConfiguration = {
      iceServers: [
        { urls: 'stun:stun.l.google.com:19302' },
        { urls: 'stun:stun1.l.google.com:19302' }
      ]
    };

    const connection = new RTCPeerConnection(configuration);

    // Добавляем локальный поток
    if (this.localStream) {
      this.localStream.getTracks().forEach(track => {
        connection.addTrack(track, this.localStream!);
      });
    }

    // Добавляем видеопоток если есть
    if (this.videoStream) {
      this.videoStream.getTracks().forEach(track => {
        connection.addTrack(track, this.videoStream!);
      });
    }

    // Обработчики событий соединения
    connection.onicecandidate = (event) => {
      if (event.candidate && this.currentChannelId) {
        this.signaling.send({
          type: 'ice-candidate',
          from: this.userId,
          to: userId,
          channelId: this.currentChannelId,
          payload: { candidate: event.candidate },
          timestamp: Date.now()
        });
      }
    };

    connection.ontrack = (event) => {
      const remoteStream = event.streams[0];
      this.remoteStreams.set(userId, remoteStream);
      this.emit('streamAdded', { userId, stream: remoteStream });
    };

    connection.onconnectionstatechange = () => {
      console.log(`🔗 Connection state for ${userId}:`, connection.connectionState);

      if (connection.connectionState === 'connected') {
        this.emit('userConnected', { userId });
      } else if (connection.connectionState === 'disconnected' ||
                 connection.connectionState === 'failed') {
        this.remoteStreams.delete(userId);
        this.connections.delete(userId);
        this.emit('userDisconnected', { userId });
      }
    };

    this.connections.set(userId, connection);
    return connection;
  }

  // Видеозвонки (базовая реализация)
  async startVideoCall(userId: string): Promise<void> {
    try {
      console.log(`📹 Starting video call with: ${userId}`);

      // Получаем видеопоток
      await this.getVideoStream();

      // Отправляем сигнал о начале видеозвонка
      this.signaling.send({
        type: 'video-call-start',
        from: this.userId,
        to: userId,
        channelId: this.currentChannelId!,
        payload: { hasVideo: true },
        timestamp: Date.now()
      });

      this.emit('videoCallStarted', { userId });
    } catch (error) {
      console.error('❌ Failed to start video call:', error);
      throw error;
    }
  }

  async acceptVideoCall(callId: string): Promise<void> {
    try {
      console.log(`📹 Accepting video call: ${callId}`);

      // Получаем видеопоток
      await this.getVideoStream();

      // Отправляем сигнал о принятии видеозвонка
      this.signaling.send({
        type: 'video-call-accept',
        from: this.userId,
        channelId: this.currentChannelId!,
        payload: { callId },
        timestamp: Date.now()
      });

      this.emit('videoCallAccepted', { callId });
    } catch (error) {
      console.error('❌ Failed to accept video call:', error);
      throw error;
    }
  }

  async endVideoCall(): Promise<void> {
    console.log('📹 Ending video call');

    // Останавливаем видеопоток
    if (this.videoStream) {
      this.videoStream.getTracks().forEach(track => track.stop());
      this.videoStream = null;
    }

    // Отправляем сигнал о завершении видеозвонка
    this.signaling.send({
      type: 'video-call-end',
      from: this.userId,
      channelId: this.currentChannelId!,
      timestamp: Date.now()
    });

    this.emit('videoCallEnded');
  }

  // Получение текущего состояния
  getVideoState(): { isVideoEnabled: boolean; isAudioInCallEnabled: boolean } {
    return {
      isVideoEnabled: this.isVideoEnabled,
      isAudioInCallEnabled: this.isAudioInCallEnabled
    };
  }

  // Очистка ресурсов
  destroy(): void {
    console.log('🧹 Destroying VoiceChannelService');

    this.leaveChannel();
    this.signaling.disconnect();
    this.removeAllListeners();

    this.connections.forEach(connection => connection.close());
    this.connections.clear();
    this.remoteStreams.clear();

    // Останавливаем видеопоток
    if (this.videoStream) {
      this.videoStream.getTracks().forEach(track => track.stop());
      this.videoStream = null;
    }
  }
}