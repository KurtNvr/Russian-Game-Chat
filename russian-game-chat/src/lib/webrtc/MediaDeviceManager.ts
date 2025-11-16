export class MediaDeviceManager {
  private static instance: MediaDeviceManager;
  private devices: MediaDeviceInfo[] = [];
  private audioStream: MediaStream | null = null;
  private videoStream: MediaStream | null = null;

  private constructor() {}

  public static getInstance(): MediaDeviceManager {
    if (!MediaDeviceManager.instance) {
      MediaDeviceManager.instance = new MediaDeviceManager();
    }
    return MediaDeviceManager.instance;
  }

  // Получение списка устройств
  async getDevices(): Promise<MediaDeviceInfo[]> {
    try {
      if (!navigator.mediaDevices?.enumerateDevices) {
        throw new Error('MediaDevices API not supported');
      }

      // Запрашиваем разрешение на доступ к устройствам
      await navigator.mediaDevices.getUserMedia({ audio: true, video: true });

      this.devices = await navigator.mediaDevices.enumerateDevices();
      return this.devices;
    } catch (error) {
      console.error('Error getting devices:', error);
      throw error;
    }
  }

  // Получение аудиопотока
  async getAudioStream(constraints: MediaStreamConstraints = {}): Promise<MediaStream> {
    try {
      // Явно указываем типы для аудио констрейнтов
      const audioConstraints: MediaTrackConstraints = {
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
        ...(constraints.audio as MediaTrackConstraints || {})
      };

      const defaultConstraints: MediaStreamConstraints = {
        audio: audioConstraints,
        video: false
      };

      this.audioStream = await navigator.mediaDevices.getUserMedia(defaultConstraints);
      return this.audioStream;
    } catch (error) {
      console.error('Error getting audio stream:', error);
      throw error;
    }
  }

  // Получение видеопотока
  async getVideoStream(constraints: MediaStreamConstraints = {}): Promise<MediaStream> {
    try {
      // Явно указываем типы для видео констрейнтов
      const videoConstraints: MediaTrackConstraints = {
        width: { ideal: 1280 },
        height: { ideal: 720 },
        frameRate: { ideal: 30 },
        ...(constraints.video as MediaTrackConstraints || {})
      };

      const defaultConstraints: MediaStreamConstraints = {
        audio: false,
        video: videoConstraints
      };

      this.videoStream = await navigator.mediaDevices.getUserMedia(defaultConstraints);
      return this.videoStream;
    } catch (error) {
      console.error('Error getting video stream:', error);
      throw error;
    }
  }

  // Получение аудио и видео потока вместе
  async getMediaStream(constraints: MediaStreamConstraints = {}): Promise<MediaStream> {
    try {
      const audioConstraints: MediaTrackConstraints = {
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
        ...(constraints.audio as MediaTrackConstraints || {})
      };

      const videoConstraints: MediaTrackConstraints = {
        width: { ideal: 1280 },
        height: { ideal: 720 },
        frameRate: { ideal: 30 },
        ...(constraints.video as MediaTrackConstraints || {})
      };

      const mediaConstraints: MediaStreamConstraints = {
        audio: audioConstraints,
        video: videoConstraints
      };

      const stream = await navigator.mediaDevices.getUserMedia(mediaConstraints);

      // Сохраняем потоки отдельно для управления
      const audioTracks = stream.getAudioTracks();
      const videoTracks = stream.getVideoTracks();

      if (audioTracks.length > 0) {
        this.audioStream = new MediaStream(audioTracks);
      }
      if (videoTracks.length > 0) {
        this.videoStream = new MediaStream(videoTracks);
      }

      return stream;
    } catch (error) {
      console.error('Error getting media stream:', error);
      throw error;
    }
  }

  // Получение только аудиоустройств
  async getAudioDevices(): Promise<MediaDeviceInfo[]> {
    const devices = await this.getDevices();
    return devices.filter(device => device.kind === 'audioinput');
  }

  // Получение только видеоустройств
  async getVideoDevices(): Promise<MediaDeviceInfo[]> {
    const devices = await this.getDevices();
    return devices.filter(device => device.kind === 'videoinput');
  }

  // Получение только устройств вывода
  async getOutputDevices(): Promise<MediaDeviceInfo[]> {
    const devices = await this.getDevices();
    return devices.filter(device => device.kind === 'audiooutput');
  }

  // Смена аудиоустройства
  async switchAudioInput(deviceId: string): Promise<MediaStream> {
    this.stopAudioStream();

    const constraints: MediaStreamConstraints = {
      audio: { deviceId: { exact: deviceId } },
      video: false
    };

    return this.getAudioStream(constraints);
  }

  // Смена видеоустройства
  async switchVideoInput(deviceId: string): Promise<MediaStream> {
    this.stopVideoStream();

    const constraints: MediaStreamConstraints = {
      audio: false,
      video: { deviceId: { exact: deviceId } }
    };

    return this.getVideoStream(constraints);
  }

  // Проверка поддержки устройств
  async checkDevicePermissions(): Promise<{ audio: boolean; video: boolean }> {
    try {
      const audioStream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false })
        .then(stream => {
          stream.getTracks().forEach(track => track.stop());
          return true;
        })
        .catch(() => false);

      const videoStream = await navigator.mediaDevices.getUserMedia({ audio: false, video: true })
        .then(stream => {
          stream.getTracks().forEach(track => track.stop());
          return true;
        })
        .catch(() => false);

      return { audio: audioStream, video: videoStream };
    } catch (error) {
      console.error('Error checking device permissions:', error);
      return { audio: false, video: false };
    }
  }

  // Получение поддерживаемых ограничений
  getSupportedConstraints(): MediaTrackSupportedConstraints {
    return navigator.mediaDevices.getSupportedConstraints();
  }

  // Остановка аудиопотока
  stopAudioStream(): void {
    if (this.audioStream) {
      this.audioStream.getTracks().forEach(track => track.stop());
      this.audioStream = null;
    }
  }

  // Остановка видеопотока
  stopVideoStream(): void {
    if (this.videoStream) {
      this.videoStream.getTracks().forEach(track => track.stop());
      this.videoStream = null;
    }
  }

  // Остановка всех потоков
  stopAllStreams(): void {
    this.stopAudioStream();
    this.stopVideoStream();
  }

  // Получение текущего аудиопотока
  getCurrentAudioStream(): MediaStream | null {
    return this.audioStream;
  }

  // Получение текущего видеопотока
  getCurrentVideoStream(): MediaStream | null {
    return this.videoStream;
  }

  // Очистка
  destroy(): void {
    this.stopAllStreams();
    this.devices = [];
  }
}

export default MediaDeviceManager;