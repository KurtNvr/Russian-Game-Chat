export interface RTCConfig {
  iceServers: RTCIceServer[];
  iceTransportPolicy?: 'relay' | 'all';
  bundlePolicy?: RTCBundlePolicy;
  rtcpMuxPolicy?: RTCRtcpMuxPolicy;
  iceCandidatePoolSize?: number;
}

export interface MediaConstraints {
  audio: MediaTrackConstraints;
  video: boolean | MediaTrackConstraints;
}

export interface ReconnectionConfig {
  maxAttempts: number;
  baseDelay: number;
  maxDelay: number;
}

export interface WebRTCConfig {
  // WebSocket URL для signaling
  wsUrl: string;

  // STUN/TURN серверы
  iceServers: RTCIceServer[];

  // Настройки медиа
  mediaConstraints: MediaConstraints;

  // Настройки PeerConnection
  pcConfig: RTCConfig;

  // Настройки переподключения
  reconnection: ReconnectionConfig;

  // Таймауты
  timeouts: {
    iceGathering: number;
    connection: number;
    offer: number;
  };
}

// Получение конфигурации TURN серверов из переменных окружения
const getTurnServers = (): RTCIceServer[] => {
  console.log('🔧 Using public TURN servers (no Docker required)');

  return [
    // Primary TURN servers
    {
      urls: 'turn:openrelay.metered.ca:80',
      username: 'openrelayproject',
      credential: 'openrelayproject'
    },
    {
      urls: 'turn:openrelay.metered.ca:443',
      username: 'openrelayproject',
      credential: 'openrelayproject'
    },
    {
      urls: 'turn:openrelay.metered.ca:443?transport=tcp',
      username: 'openrelayproject',
      credential: 'openrelayproject'
    },
    // Backup TURN servers
    {
      urls: 'turn:turn.terminal123.com:3478',
      username: 'test',
      credential: 'test123'
    },
    {
      urls: 'turn:relay1.expressturn.com:3478',
      username: 'efDVBk7DkiVHhGKVi6',
      credential: '9Hh0RdV0B0aXj0aM'
    }
  ];
};

// Получение STUN серверов
const getStunServers = (): RTCIceServer[] => {
  return [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
    { urls: 'stun:stun2.l.google.com:19302' },
    { urls: 'stun:stun3.l.google.com:19302' },
    { urls: 'stun:stun4.l.google.com:19302' },
    { urls: 'stun:stun.voipbuster.com:3478' },
    { urls: 'stun:stun.voipstunt.com:3478' }
  ];
};

// Основная конфигурация WebRTC
export const WebRTCConfig: WebRTCConfig = {
  // WebSocket URL для signaling
  wsUrl: process.env.NEXT_PUBLIC_WS_URL || 'ws://localhost:8080/ws',

  // STUN/TURN серверы
  iceServers: [
    ...getStunServers(),
    ...getTurnServers()
  ],

  // Настройки медиа
  mediaConstraints: {
    audio: {
      echoCancellation: true,
      noiseSuppression: true,
      autoGainControl: true,
      channelCount: 1,
      sampleRate: 48000,
      sampleSize: 16,
      // Опционально: конкретные устройства
      // deviceId: { exact: deviceId }
    },
    video: false
  },

  // Настройки PeerConnection
  pcConfig: {
    iceServers: [
      ...getStunServers(),
      ...getTurnServers()
    ],
    iceCandidatePoolSize: 10,
    bundlePolicy: 'max-bundle',
    rtcpMuxPolicy: 'require',
    iceTransportPolicy: 'all' // Можно изменить на 'relay' для принудительного использования TURN
  },

  // Настройки переподключения
  reconnection: {
    maxAttempts: 5,
    baseDelay: 1000,
    maxDelay: 30000
  },

  // Таймауты
  timeouts: {
    iceGathering: 10000, // 10 секунд
    connection: 30000,   // 30 секунд
    offer: 5000          // 5 секунд
  }
};

// Утилиты для работы с конфигурацией
export const getRTCConfiguration = (forceRelay: boolean = false): RTCConfig => {
  const config = { ...WebRTCConfig.pcConfig };

  if (forceRelay) {
    config.iceTransportPolicy = 'relay';
    console.log('🔧 Forcing relay-only connection');
  }

  return config;
};

export const getMediaConstraints = (deviceId?: string): MediaStreamConstraints => {
  const constraints = { ...WebRTCConfig.mediaConstraints };

  if (deviceId && constraints.audio) {
    (constraints.audio as MediaTrackConstraints).deviceId = { exact: deviceId };
  }

  return constraints;
};

// Диагностика ICE серверов
export const validateIceServers = (): { stun: number; turn: number } => {
  const iceServers = WebRTCConfig.iceServers;
  let stunCount = 0;
  let turnCount = 0;

  iceServers.forEach(server => {
    if (Array.isArray(server.urls)) {
      server.urls.forEach(url => {
        if (url.startsWith('stun:')) stunCount++;
        if (url.startsWith('turn:')) turnCount++;
      });
    } else if (typeof server.urls === 'string') {
      if (server.urls.startsWith('stun:')) stunCount++;
      if (server.urls.startsWith('turn:')) turnCount++;
    }
  });

  console.log(`🔍 ICE Servers: ${stunCount} STUN, ${turnCount} TURN`);
  return { stun: stunCount, turn: turnCount };
};

// Экспорт констант для использования в других модулях
export const ICE_GATHERING_TIMEOUT = WebRTCConfig.timeouts.iceGathering;
export const CONNECTION_TIMEOUT = WebRTCConfig.timeouts.connection;
export const OFFER_TIMEOUT = WebRTCConfig.timeouts.offer;