export class AudioDeviceService {
  private availableDevices: MediaDeviceInfo[] = [];
  private selectedInputDevice: string | null = null;
  private selectedOutputDevice: string | null = null;

  async initialize() {
    try {
      // Запрашиваем разрешение на доступ к микрофону
      await navigator.mediaDevices.getUserMedia({ audio: true });
      await this.refreshDevices();
    } catch (error) {
      console.error('Failed to initialize audio devices:', error);
      throw error;
    }
  }

  async refreshDevices(): Promise<MediaDeviceInfo[]> {
    this.availableDevices = await navigator.mediaDevices.enumerateDevices();
    return this.availableDevices;
  }

  getAudioInputDevices(): MediaDeviceInfo[] {
    return this.availableDevices.filter(device =>
      device.kind === 'audioinput'
    );
  }

  getAudioOutputDevices(): MediaDeviceInfo[] {
    return this.availableDevices.filter(device =>
      device.kind === 'audiooutput'
    );
  }

  async setInputDevice(deviceId: string): Promise<void> {
    this.selectedInputDevice = deviceId;

    // Сохраняем в localStorage
    localStorage.setItem('audioInputDevice', deviceId);

    // Уведомляем о изменении устройства
    this.emitDeviceChanged();
  }

  async setOutputDevice(deviceId: string): Promise<void> {
    this.selectedOutputDevice = deviceId;

    // Для браузеров поддерживающих setSinkId
    if ('setSinkId' in HTMLAudioElement.prototype) {
      const audioElements = document.querySelectorAll('audio');
      for (const audio of audioElements) {
        try {
          await (audio as any).setSinkId(deviceId);
        } catch (error) {
          console.warn('Failed to set audio output device:', error);
        }
      }
    }

    localStorage.setItem('audioOutputDevice', deviceId);
    this.emitDeviceChanged();
  }

  getSelectedInputDevice(): string | null {
    return this.selectedInputDevice || localStorage.getItem('audioInputDevice');
  }

  getSelectedOutputDevice(): string | null {
    return this.selectedOutputDevice || localStorage.getItem('audioOutputDevice');
  }

  async testMicrophone(deviceId?: string): Promise<AnalyserNode> {
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: deviceId ? { deviceId: { exact: deviceId } } : true
    });

    const audioContext = new AudioContext();
    const analyser = audioContext.createAnalyser();
    const source = audioContext.createMediaStreamSource(stream);

    source.connect(analyser);
    analyser.fftSize = 256;

    // Автоматически остановим тест через 10 секунд
    setTimeout(() => {
      stream.getTracks().forEach(track => track.stop());
      audioContext.close();
    }, 10000);

    return analyser;
  }

  private emitDeviceChanged() {
    window.dispatchEvent(new CustomEvent('audio:deviceschanged'));
  }
}