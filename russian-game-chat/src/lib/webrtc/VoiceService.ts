import { WebRTCConfig, getRTCConfiguration, getMediaConstraints, validateIceServers } from './config';
import { VoiceSignalingAdapter, VoiceSignalingMessage } from './VoiceSignalingAdapter';
import { useAuthStore } from '@/stores/auth-store';

export interface VoiceServiceEvents {
  'local-stream': (stream: MediaStream) => void;
  'remote-stream': (userId: string, stream: MediaStream) => void;
  'stream-removed': (userId: string) => void;
  'user-joined': (userId: string, username: string) => void;
  'user-left': (userId: string) => void;
  'user-status': (userId: string, status: { muted: boolean; deafened: boolean; speaking: boolean }) => void;
  'connection-state': (state: string) => void;
  'connection-stats': (userId: string, stats: ConnectionStats) => void;
  'ice-servers-updated': (stats: { stun: number; turn: number }) => void;
  'error': (error: Error) => void;
  'warning': (message: string) => void;
}

export interface VoiceConnection {
  userId: string;
  channelId: string;
  peerConnection: RTCPeerConnection;
  audioElement: HTMLAudioElement;
  stream: MediaStream;
  isMuted: boolean;
  isDeafened: boolean;
  connectionStats?: ConnectionStats;
}

export interface VoiceParticipant {
  userId: string;
  username: string;
  channelId: string;
  isSpeaking: boolean;
  isMuted: boolean;
  isDeafened: boolean;
  stream?: MediaStream;
  joinedAt?: string;
  connectionQuality?: 'excellent' | 'good' | 'poor' | 'failed';
}

export interface ConnectionStats {
  packetsLost: number;
  packetsSent: number;
  packetsReceived: number;
  bytesSent: number;
  bytesReceived: number;
  rtt: number;
  jitter: number;
  quality: 'excellent' | 'good' | 'poor' | 'failed';
}

export class VoiceService {
  private static instance: VoiceService;
  private connections: Map<string, VoiceConnection> = new Map();
  private peerConnections: Map<string, RTCPeerConnection> = new Map();
  private localStream: MediaStream | null = null;
  private signaling: VoiceSignalingAdapter;
  private currentUserId: string = '';
  private currentChannelId: string = '';
  private speakingUsers: Set<string> = new Set();
  private audioContexts: Map<string, AudioContext> = new Map();
  private statsIntervals: Map<string, NodeJS.Timeout> = new Map();
  private connectionAttempts: number = 0;
  private maxConnectionAttempts: number = 3;
  private isUsingRelay: boolean = false;

  private eventListeners: { [K in keyof VoiceServiceEvents]: VoiceServiceEvents[K][] } = {
    'local-stream': [],
    'remote-stream': [],
    'stream-removed': [],
    'user-joined': [],
    'user-left': [],
    'user-status': [],
    'connection-state': [],
    'connection-stats': [],
    'ice-servers-updated': [],
    'error': [],
    'warning': []
  };

  private constructor() {
    this.signaling = new VoiceSignalingAdapter(this.getVoiceToken.bind(this));
    this.setupSignalingListeners();

    // Валидируем ICE серверы при инициализации
    this.validateIceConfiguration();
  }

  public static getInstance(): VoiceService {
    if (!VoiceService.instance) {
      VoiceService.instance = new VoiceService();
    }
    return VoiceService.instance;
  }

  public async initialize(userId: string): Promise<void> {
    console.log('🎧 VoiceService: Starting initialization for user:', userId);
    this.currentUserId = userId;

    try {
      // Проверяем доступность WebSocket URL
      const wsUrl = process.env.NEXT_PUBLIC_WS_URL || 'ws://localhost:8080';
      console.log('🎧 VoiceService: WebSocket URL:', wsUrl);

      // Пробуем подключиться к signaling
      console.log('🎧 VoiceService: Connecting to signaling...');
      await this.signaling.connect();

      console.log('✅ VoiceService initialized successfully for user:', userId);

      // Проверяем доступность медиа устройств (но не блокируем инициализацию при ошибке)
      this.checkMediaDevices().catch(error => {
        console.warn('⚠️ Media devices check failed (non-critical):', error);
      });

    } catch (error) {
      console.error('❌ VoiceService initialization failed:', error);

      // Детализируем ошибку
      let detailedError: Error;
      if (error instanceof Error) {
        detailedError = error;
      } else if (typeof error === 'string') {
        detailedError = new Error(error);
      } else {
        detailedError = new Error(`Voice service initialization failed: ${JSON.stringify(error)}`);
      }

      this.emit('error', detailedError);
      throw detailedError;
    }
  }

  private async checkMediaDevices(): Promise<void> {
    try {
      // Проверяем доступность медиа устройств без запроса разрешений
      const devices = await navigator.mediaDevices.enumerateDevices();
      const audioInputs = devices.filter(device => device.kind === 'audioinput');
      const audioOutputs = devices.filter(device => device.kind === 'audiooutput');

      console.log(`🎧 Found ${audioInputs.length} audio input devices and ${audioOutputs.length} output devices`);

      if (audioInputs.length === 0) {
        console.warn('⚠️ No audio input devices found');
        this.emit('warning', 'No microphone devices detected. Voice calls may not work.');
      }

    } catch (error) {
      console.warn('⚠️ Could not enumerate media devices:', error);
      // Не выбрасываем ошибку - это не критично для инициализации
    }
  }

  private validateIceConfiguration(): void {
    const iceStats = validateIceServers();
    this.emit('ice-servers-updated', iceStats);

    if (iceStats.turn === 0) {
      console.warn('⚠️ No TURN servers configured - NAT traversal may fail');
      this.emit('warning', 'No TURN servers configured. Voice calls may not work in restricted networks.');
    }
  }

  public async joinChannel(channelId: string, forceRelay: boolean = false): Promise<void> {
    if (this.currentChannelId === channelId) {
      console.log('ℹ️ Already in this voice channel');
      return;
    }

    try {
      // Выходим из текущего канала если есть
      if (this.currentChannelId) {
        await this.leaveChannel();
      }

      console.log('🎧 Joining voice channel:', channelId);

      // УБИРАЕМ АВТОМАТИЧЕСКОЕ ПОЛУЧЕНИЕ МИКРОФОНА
      // await this.initializeLocalStream();

      // Сначала подключаем signaling
      if (!this.signaling.isReady()) {
        await this.signaling.connect();
      }

      // Уведомляем сервер о подключении
      this.signaling.send({
        type: 'join',
        from: this.currentUserId,
        channelId: channelId,
        timestamp: Date.now()
      });

      this.currentChannelId = channelId;
      this.emit('connection-state', 'connected');

      console.log('✅ Voice channel join initiated');

    } catch (error) {
      console.error('❌ Failed to join voice channel:', error);
      this.emit('error', error as Error);
      throw error;
    }
  }

  public async leaveChannel(): Promise<void> {
    if (!this.currentChannelId) return;

    console.log('🎧 Leaving voice channel:', this.currentChannelId);

    try {
      // Уведомляем сервер о выходе
      this.signaling.send({
        type: 'leave',
        from: this.currentUserId,
        channelId: this.currentChannelId,
        timestamp: Date.now()
      });

      // Останавливаем мониторинг статистики
      this.statsIntervals.forEach((interval, userId) => {
        clearInterval(interval);
      });
      this.statsIntervals.clear();

      // Закрываем все PeerConnection
      this.peerConnections.forEach((pc, userId) => {
        pc.close();
      });
      this.peerConnections.clear();

      // Останавливаем локальный поток
      if (this.localStream) {
        this.localStream.getTracks().forEach(track => track.stop());
        this.localStream = null;
      }

      // Очищаем соединения
      this.connections.forEach(connection => {
        connection.audioElement.remove();
      });
      this.connections.clear();

      // Закрываем все AudioContext
      this.audioContexts.forEach(context => {
        context.close();
      });
      this.audioContexts.clear();

      this.currentChannelId = '';
      this.speakingUsers.clear();
      this.connectionAttempts = 0;
      this.isUsingRelay = false;

      this.emit('connection-state', 'disconnected');

    } catch (error) {
      console.error('❌ Error leaving voice channel:', error);
      this.emit('error', error as Error);
      throw error;
    }
  }

  // Переключение в relay-режим при проблемах с соединением
  public async switchToRelayMode(): Promise<void> {
    if (this.isUsingRelay) {
      console.log('ℹ️ Already in relay mode');
      return;
    }

    console.log('🔧 Switching to relay mode...');
    const currentChannel = this.currentChannelId;

    if (currentChannel) {
      await this.leaveChannel();
      await this.joinChannel(currentChannel, true);
    }
  }

  public async toggleMute(): Promise<boolean> {
    if (!this.localStream) return false;

    const audioTracks = this.localStream.getAudioTracks();
    if (audioTracks.length === 0) return false;

    const newMuteState = !audioTracks[0].enabled;
    audioTracks[0].enabled = newMuteState;

    // Уведомляем сервер
    this.signaling.send({
      type: 'mute',
      from: this.currentUserId,
      channelId: this.currentChannelId,
      payload: { muted: !newMuteState },
      timestamp: Date.now()
    });

    // Отправляем через data channel всем подключенным пользователям
    this.broadcastData({
      type: 'user-mute',
      userId: this.currentUserId,
      muted: !newMuteState,
      timestamp: Date.now()
    });

    return !newMuteState;
  }

  public async toggleDeafen(): Promise<boolean> {
    const newDeafenState = !this.isDeafened();

    // Управляем громкостью всех удаленных потоков
    this.connections.forEach(connection => {
      connection.audioElement.muted = newDeafenState;
      connection.isDeafened = newDeafenState;
    });

    // Уведомляем сервер
    this.signaling.send({
      type: 'deafen',
      from: this.currentUserId,
      channelId: this.currentChannelId,
      payload: { deafened: newDeafenState },
      timestamp: Date.now()
    });

    // Отправляем через data channel
    this.broadcastData({
      type: 'user-deafen',
      userId: this.currentUserId,
      deafened: newDeafenState,
      timestamp: Date.now()
    });

    return newDeafenState;
  }

  private broadcastData(data: any): void {
    this.connections.forEach(connection => {
      // В реальной реализации здесь будет отправка через data channel
      // или через signaling сервер
      console.log('📨 Broadcasting data:', data);
    });
  }

  public isMuted(): boolean {
    if (!this.localStream) return true;
    const audioTracks = this.localStream.getAudioTracks();
    return audioTracks.length > 0 ? !audioTracks[0].enabled : true;
  }

  public isDeafened(): boolean {
    const firstConnection = Array.from(this.connections.values())[0];
    return firstConnection ? firstConnection.isDeafened : false;
  }

  public getParticipants(): VoiceParticipant[] {
    const participants: VoiceParticipant[] = [];

    this.connections.forEach(connection => {
      if (connection.channelId === this.currentChannelId) {
        participants.push({
          userId: connection.userId,
          username: connection.userId,
          channelId: connection.channelId,
          isSpeaking: this.isUserSpeaking(connection.userId),
          isMuted: connection.isMuted,
          isDeafened: connection.isDeafened,
          stream: connection.stream,
          connectionQuality: connection.connectionStats?.quality
        });
      }
    });

    // Добавляем текущего пользователя
    participants.push({
      userId: this.currentUserId,
      username: this.currentUserId,
      channelId: this.currentChannelId,
      isSpeaking: this.isUserSpeaking(this.currentUserId),
      isMuted: this.isMuted(),
      isDeafened: this.isDeafened(),
      stream: this.localStream || undefined,
      connectionQuality: 'excellent' // Локальное соединение всегда отличное
    });

    return participants;
  }

  public disconnect(): void {
    this.leaveChannel().catch(console.error);
    this.signaling.disconnect();
    this.connections.clear();
    this.peerConnections.clear();
    this.speakingUsers.clear();
    this.audioContexts.clear();
    this.statsIntervals.clear();
  }

  public isUserSpeaking(userId: string): boolean {
    return this.speakingUsers.has(userId);
  }

  public setUserSpeaking(userId: string, speaking: boolean): void {
    if (speaking) {
      this.speakingUsers.add(userId);
    } else {
      this.speakingUsers.delete(userId);
    }

    // Уведомляем сервер об изменении состояния речи
    if (this.currentChannelId) {
      this.signaling.send({
        type: 'speaking',
        from: this.currentUserId,
        channelId: this.currentChannelId,
        payload: { speaking },
        timestamp: Date.now()
      });
    }
  }

  public getCurrentChannelId(): string {
    return this.currentChannelId;
  }

  public getCurrentUserId(): string {
    return this.currentUserId;
  }

  public getConnectionStats(userId: string): ConnectionStats | undefined {
    return this.connections.get(userId)?.connectionStats;
  }

  // Event handling
  public on<K extends keyof VoiceServiceEvents>(event: K, listener: VoiceServiceEvents[K]): void {
    this.eventListeners[event].push(listener);
  }

  public off<K extends keyof VoiceServiceEvents>(event: K, listener: VoiceServiceEvents[K]): void {
    this.eventListeners[event] = this.eventListeners[event].filter(l => l !== listener);
  }

  private emit<K extends keyof VoiceServiceEvents>(event: K, ...args: Parameters<VoiceServiceEvents[K]>): void {
    this.eventListeners[event].forEach(listener => {
      try {
        (listener as Function)(...args);
      } catch (error) {
        console.error(`❌ Error in voice service event listener for ${event}:`, error);
      }
    });
  }

  private async getVoiceToken(): Promise<string> {
    try {
      // Используем API route Next.js для получения токена
      const response = await fetch('/api/voice-token', {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        }
      });

      if (response.ok) {
        const data = await response.json();
        console.log('✅ Voice token received:', data.token);
        return data.token;
      } else {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
    } catch (error) {
      console.warn('⚠️ Failed to get voice token from API, using fallback:', error);
      // Fallback токен
      return `voice-token-${this.currentUserId}-${Date.now()}-${Math.random().toString(36).substring(2, 10)}`;
    }
  }

  private async initializeLocalStream(): Promise<void> {
    if (this.localStream) {
      return;
    }

    try {
      // ПРОСТЫЕ ОГРАНИЧЕНИЯ - только аудио
      this.localStream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true
        },
        video: false
      });

      console.log('✅ Local audio stream acquired');
      this.emit('local-stream', this.localStream);

    } catch (error) {
      console.error('❌ Failed to get local audio stream:', error);
      // НЕ ВЫБРАСЫВАЕМ ОШИБКУ - позволяем продолжить без микрофона
      console.warn('⚠️ Continuing without microphone access');
    }
  }

  private setupLocalAudioAnalysis(stream: MediaStream): void {
    try {
      const audioContext = new AudioContext();
      const analyser = audioContext.createAnalyser();
      const source = audioContext.createMediaStreamSource(stream);
      source.connect(analyser);

      analyser.fftSize = 256;
      const bufferLength = analyser.frequencyBinCount;
      const dataArray = new Uint8Array(bufferLength);

      const checkSpeaking = () => {
        if (audioContext.state !== 'running') {
          requestAnimationFrame(checkSpeaking);
          return;
        }

        analyser.getByteFrequencyData(dataArray);

        let sum = 0;
        for (let i = 0; i < bufferLength; i++) {
          sum += dataArray[i];
        }
        const average = sum / bufferLength;

        const isSpeaking = average > 20;
        const currentlySpeaking = this.isUserSpeaking(this.currentUserId);

        if (isSpeaking !== currentlySpeaking) {
          this.setUserSpeaking(this.currentUserId, isSpeaking);
        }

        requestAnimationFrame(checkSpeaking);
      };

      checkSpeaking();
    } catch (error) {
      console.warn('⚠️ Failed to setup local audio analysis:', error);
    }
  }

  private async createPeerConnection(channelId: string, forceRelay: boolean = false): Promise<RTCPeerConnection> {
    const configuration = getRTCConfiguration(forceRelay);

    console.log(`🔧 Creating PeerConnection with ${configuration.iceServers.length} ICE servers`);
    if (forceRelay) {
      console.log('🔧 Relay-only mode enabled');
    }

    const peerConnection = new RTCPeerConnection(configuration);

    // Добавляем локальный поток
    if (this.localStream) {
      this.localStream.getTracks().forEach(track => {
        peerConnection.addTrack(track, this.localStream!);
      });
    }

    // Настраиваем обработчики событий
    peerConnection.onicecandidate = (event) => {
      if (event.candidate) {
        console.log('🧊 New ICE candidate:', event.candidate.candidate.substring(0, 50) + '...');

        this.signaling.send({
          type: 'ice-candidate',
          from: this.currentUserId,
          to: 'all',
          channelId: channelId,
          payload: { candidate: event.candidate },
          timestamp: Date.now()
        });
      } else {
        console.log('✅ ICE gathering complete');
      }
    };

    peerConnection.ontrack = (event) => {
      console.log('✅ Received remote stream with', event.streams[0].getTracks().length, 'tracks');
      const [remoteStream] = event.streams;

      // Генерируем ID для удаленного пользователя
      const remoteUserId = `remote-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
      this.handleRemoteStream(remoteStream, remoteUserId, peerConnection);
    };

    peerConnection.onconnectionstatechange = () => {
      const state = peerConnection.connectionState;
      console.log('🔄 PeerConnection state:', state);
      this.emit('connection-state', state);

      if (state === 'connected') {
        console.log('✅ PeerConnection established successfully');
        this.connectionAttempts = 0; // Сброс счетчика попыток при успешном подключении
      } else if (state === 'failed') {
        console.error('❌ PeerConnection failed');

        // Автоматическое переключение на relay режим при неудаче
        if (!this.isUsingRelay && this.connectionAttempts >= 1) {
          console.log('🔄 Auto-switching to relay mode...');
          this.switchToRelayMode().catch(console.error);
        }
      }
    };

    peerConnection.oniceconnectionstatechange = () => {
      const state = peerConnection.iceConnectionState;
      console.log('🧊 ICE connection state:', state);

      if (state === 'failed') {
        console.error('❌ ICE connection failed');
        this.emit('error', new Error('ICE connection failed'));
      } else if (state === 'disconnected') {
        console.warn('⚠️ ICE connection disconnected');
        this.emit('warning', 'Connection unstable');
      }
    };

    // Data channel для метаданных
    this.setupDataChannel(peerConnection);

    this.peerConnections.set(channelId, peerConnection);
    return peerConnection;
  }

  private setupDataChannel(peerConnection: RTCPeerConnection): void {
    try {
      const dataChannel = peerConnection.createDataChannel('metadata', {
        ordered: true,
        protocol: 'json'
      });

      dataChannel.onopen = () => {
        console.log('✅ Data channel opened');
      };

      dataChannel.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          this.handleDataChannelMessage(data);
        } catch (error) {
          console.warn('⚠️ Failed to parse data channel message:', error);
        }
      };
    } catch (error) {
      console.warn('⚠️ Failed to create data channel:', error);
    }
  }

  private handleDataChannelMessage(data: any): void {
    // Обработка сообщений data channel
    switch (data.type) {
      case 'user-mute':
        this.updateUserMuteStatus(data.userId, data.muted);
        break;
      case 'user-deafen':
        this.updateUserDeafenStatus(data.userId, data.deafened);
        break;
      case 'ping':
        // Ответ на ping для проверки соединения
        this.sendDataChannelMessage({ type: 'pong', timestamp: data.timestamp });
        break;
    }
  }

  private updateUserMuteStatus(userId: string, muted: boolean): void {
    const connection = this.connections.get(userId);
    if (connection) {
      connection.isMuted = muted;
      this.emit('user-status', userId, {
        muted,
        deafened: connection.isDeafened,
        speaking: this.isUserSpeaking(userId)
      });
    }
  }

  private updateUserDeafenStatus(userId: string, deafened: boolean): void {
    const connection = this.connections.get(userId);
    if (connection) {
      connection.isDeafened = deafened;
      this.emit('user-status', userId, {
        muted: connection.isMuted,
        deafened,
        speaking: this.isUserSpeaking(userId)
      });
    }
  }

  private sendDataChannelMessage(data: any): void {
    // В реальной реализации здесь будет отправка через data channel
    console.log('📨 Would send data channel message:', data);
  }

  private handleRemoteStream(stream: MediaStream, userId: string, peerConnection: RTCPeerConnection): void {
    // Создаем аудио элемент для воспроизведения удаленного потока
    const audioElement = new Audio();
    audioElement.srcObject = stream;
    audioElement.autoplay = true;
    audioElement.volume = 0.8;

    // Сохраняем соединение
    const connection: VoiceConnection = {
      userId,
      channelId: this.currentChannelId,
      peerConnection,
      audioElement,
      stream,
      isMuted: false,
      isDeafened: false
    };

    this.connections.set(userId, connection);
    this.emit('remote-stream', userId, stream);

    // Настраиваем анализ аудиопотока для определения активности речи
    this.setupRemoteAudioAnalysis(stream, userId);

    // Запускаем мониторинг статистики соединения
    this.startConnectionMonitoring(userId, peerConnection);

    // Уведомляем UI о новом участнике
    this.emit('user-joined', userId, userId);
  }

  private setupRemoteAudioAnalysis(stream: MediaStream, userId: string): void {
    try {
      const audioContext = new AudioContext();
      const analyser = audioContext.createAnalyser();
      const source = audioContext.createMediaStreamSource(stream);
      source.connect(analyser);

      analyser.fftSize = 256;
      const bufferLength = analyser.frequencyBinCount;
      const dataArray = new Uint8Array(bufferLength);

      this.audioContexts.set(userId, audioContext);

      const checkSpeaking = () => {
        if (audioContext.state !== 'running') {
          requestAnimationFrame(checkSpeaking);
          return;
        }

        analyser.getByteFrequencyData(dataArray);

        let sum = 0;
        for (let i = 0; i < bufferLength; i++) {
          sum += dataArray[i];
        }
        const average = sum / bufferLength;

        const isSpeaking = average > 15;
        const currentlySpeaking = this.isUserSpeaking(userId);

        if (isSpeaking !== currentlySpeaking) {
          this.setUserSpeaking(userId, isSpeaking);
          this.emit('user-status', userId, {
            muted: false,
            deafened: false,
            speaking: isSpeaking
          });
        }

        requestAnimationFrame(checkSpeaking);
      };

      checkSpeaking();
    } catch (error) {
      console.warn('⚠️ Failed to setup audio analysis for user:', userId, error);
    }
  }

  private async startConnectionMonitoring(userId: string, peerConnection: RTCPeerConnection): Promise<void> {
    const interval = setInterval(async () => {
      try {
        const stats = await this.getConnectionStats(peerConnection);
        if (stats) {
          const connection = this.connections.get(userId);
          if (connection) {
            connection.connectionStats = stats;
            this.emit('connection-stats', userId, stats);
          }
        }
      } catch (error) {
        console.warn('⚠️ Failed to get connection stats for user:', userId, error);
      }
    }, 5000); // Каждые 5 секунд

    this.statsIntervals.set(userId, interval);
  }

  private async getConnectionStats(peerConnection: RTCPeerConnection): Promise<ConnectionStats> {
    try {
      const stats = await peerConnection.getStats();
      let packetsLost = 0;
      let packetsSent = 0;
      let packetsReceived = 0;
      let bytesSent = 0;
      let bytesReceived = 0;
      let rtt = 0;
      let jitter = 0;

      stats.forEach(report => {
        if (report.type === 'outbound-rtp' && report.mediaType === 'audio') {
          packetsSent = report.packetsSent || 0;
          bytesSent = report.bytesSent || 0;
        } else if (report.type === 'inbound-rtp' && report.mediaType === 'audio') {
          packetsReceived = report.packetsReceived || 0;
          packetsLost = report.packetsLost || 0;
          bytesReceived = report.bytesReceived || 0;
          jitter = report.jitter || 0;
        } else if (report.type === 'candidate-pair' && report.nominated) {
          rtt = report.currentRoundTripTime || 0;
        }
      });

      const packetLossRate = packetsSent > 0 ? (packetsLost / packetsSent) * 100 : 0;

      let quality: ConnectionStats['quality'] = 'excellent';
      if (packetLossRate > 10 || rtt > 500) {
        quality = 'failed';
      } else if (packetLossRate > 5 || rtt > 200) {
        quality = 'poor';
      } else if (packetLossRate > 2 || rtt > 100) {
        quality = 'good';
      }

      return {
        packetsLost,
        packetsSent,
        packetsReceived,
        bytesSent,
        bytesReceived,
        rtt: Math.round(rtt * 1000),
        jitter: Math.round(jitter * 1000),
        quality
      };
    } catch (error) {
      console.error('❌ Failed to get connection stats:', error);
      throw error;
    }
  }

  private setupSignalingListeners(): void {
    this.signaling.onMessage(async (message: VoiceSignalingMessage) => {
      console.log('📨 VoiceService received signaling:', message.type);

      try {
        switch (message.type) {
          case 'user-joined':
            if (message.channelId && message.from !== this.currentUserId) {
              await this.handleUserJoined(message.from, message.channelId);
              const username = message.payload?.username || message.from;
              this.emit('user-joined', message.from, username);
            }
            break;

          case 'user-left':
            if (message.from !== this.currentUserId) {
              this.handleUserLeft(message.from);
              this.emit('user-left', message.from);
            }
            break;

          case 'offer':
            if (message.from !== this.currentUserId) {
              await this.handleOffer(message.from, message.payload);
            }
            break;

          case 'answer':
            if (message.from !== this.currentUserId) {
              await this.handleAnswer(message.from, message.payload);
            }
            break;

          case 'ice-candidate':
            if (message.from !== this.currentUserId) {
              await this.handleICECandidate(message.from, message.payload.candidate);
            }
            break;

          case 'user-status':
            if (message.from !== this.currentUserId) {
              this.emit('user-status', message.from, message.payload);
            }
            break;

          case 'error':
            console.error('❌ Voice signaling error:', message.payload.error);
            this.emit('error', new Error(message.payload.error));
            break;

          default:
            console.warn('❌ Unknown signaling message type:', message.type);
        }
      } catch (error) {
        console.error('❌ Error handling signaling message:', error);
        this.emit('error', error as Error);
      }
    });

    this.signaling.onError((error) => {
      console.error('❌ Voice signaling connection error:', error);
      this.emit('error', error);
    });

    this.signaling.onClose(() => {
      console.warn('🔌 Voice signaling connection closed');
      this.emit('connection-state', 'disconnected');

      // Попытка переподключения
      setTimeout(() => {
        if (this.currentUserId) {
          this.signaling.connect().catch(console.error);
        }
      }, 3000);
    });
  }

  private async handleUserJoined(userId: string, channelId: string): Promise<void> {
    if (userId === this.currentUserId || channelId !== this.currentChannelId) return;

    console.log('👤 User joined voice channel:', userId);

    const peerConnection = this.peerConnections.get(channelId);
    if (peerConnection) {
      try {
        const offer = await peerConnection.createOffer({
          offerToReceiveAudio: true,
          offerToReceiveVideo: false
        });
        await peerConnection.setLocalDescription(offer);

        this.signaling.send({
          type: 'offer',
          from: this.currentUserId,
          to: userId,
          channelId: channelId,
          payload: { sdp: offer },
          timestamp: Date.now()
        });
      } catch (error) {
        console.error('❌ Error creating offer:', error);
        this.emit('error', error as Error);
      }
    }
  }

  private handleUserLeft(userId: string): void {
    console.log('👤 User left voice channel:', userId);

    const connection = this.connections.get(userId);
    if (connection) {
      connection.peerConnection.close();
      connection.audioElement.remove();
      this.connections.delete(userId);
      this.speakingUsers.delete(userId);
      this.emit('stream-removed', userId);

      // Закрываем AudioContext
      const audioContext = this.audioContexts.get(userId);
      if (audioContext) {
        audioContext.close();
        this.audioContexts.delete(userId);
      }
    }
  }

  private async handleOffer(fromUserId: string, offer: any): Promise<void> {
    if (fromUserId === this.currentUserId) return;

    console.log('📨 Received offer from:', fromUserId);

    const peerConnection = this.peerConnections.get(this.currentChannelId);
    if (!peerConnection) return;

    try {
      await peerConnection.setRemoteDescription(new RTCSessionDescription(offer));
      const answer = await peerConnection.createAnswer();
      await peerConnection.setLocalDescription(answer);

      this.signaling.send({
        type: 'answer',
        from: this.currentUserId,
        to: fromUserId,
        channelId: this.currentChannelId,
        payload: { sdp: answer },
        timestamp: Date.now()
      });
    } catch (error) {
      console.error('❌ Error handling offer:', error);
      this.emit('error', error as Error);
    }
  }

  private async handleAnswer(fromUserId: string, answer: any): Promise<void> {
    if (fromUserId === this.currentUserId) return;

    console.log('📨 Received answer from:', fromUserId);

    const peerConnection = this.peerConnections.get(this.currentChannelId);
    if (!peerConnection) return;

    try {
      await peerConnection.setRemoteDescription(new RTCSessionDescription(answer));
    } catch (error) {
      console.error('❌ Error handling answer:', error);
      this.emit('error', error as Error);
    }
  }

  private async handleICECandidate(fromUserId: string, candidate: RTCIceCandidate): Promise<void> {
    if (fromUserId === this.currentUserId) return;

    const peerConnection = this.peerConnections.get(this.currentChannelId);
    if (!peerConnection) return;

    try {
      await peerConnection.addIceCandidate(new RTCIceCandidate(candidate));
    } catch (error) {
      console.error('❌ Error adding ICE candidate:', error);
      this.emit('error', error as Error);
    }
  }
}