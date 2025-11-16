export class VoiceActivityDetector {
  private analyser: AnalyserNode | null = null;
  private audioContext: AudioContext | null = null;
  private dataArray: Uint8Array | null = null;
  private isSpeaking = false;
  private silenceThreshold = 20; // Порог тишины (0-255)
  private speakingThreshold = 40; // Порог речи (0-255)
  private silenceDuration = 0;
  private maxSilenceDuration = 1000; // Макс. время тишины перед отключением (мс)
  private onSpeakingChange: ((speaking: boolean) => void) | null = null;
  private animationFrameId: number | null = null;

  constructor(private stream: MediaStream) {
    this.setupAudioAnalysis();
  }

  private setupAudioAnalysis(): void {
    try {
      this.audioContext = new AudioContext();
      this.analyser = this.audioContext.createAnalyser();
      this.analyser.fftSize = 256;
      this.analyser.smoothingTimeConstant = 0.8;

      const source = this.audioContext.createMediaStreamSource(this.stream);
      source.connect(this.analyser);

      // Явно создаем ArrayBuffer для Uint8Array
      const bufferLength = this.analyser.frequencyBinCount;
      const arrayBuffer = new ArrayBuffer(bufferLength);
      this.dataArray = new Uint8Array(arrayBuffer);

      this.startDetection();
    } catch (error) {
      console.error('Failed to setup voice activity detection:', error);
    }
  }

  private startDetection(): void {
    const detect = () => {
      if (!this.analyser || !this.dataArray) return;

      // Используем временный массив для получения данных
      const tempArray = new Uint8Array(this.analyser.frequencyBinCount);
      this.analyser.getByteFrequencyData(tempArray);

      // Копируем данные в наш основной массив
      this.dataArray.set(tempArray);

      const volume = this.getVolumeLevel();
      this.updateSpeakingState(volume);

      this.animationFrameId = requestAnimationFrame(detect);
    };

    this.animationFrameId = requestAnimationFrame(detect);
  }

  private getVolumeLevel(): number {
    if (!this.dataArray) return 0;

    let sum = 0;
    for (let i = 0; i < this.dataArray.length; i++) {
      sum += this.dataArray[i];
    }
    return sum / this.dataArray.length;
  }

  private updateSpeakingState(volume: number): void {
    const wasSpeaking = this.isSpeaking;

    if (volume > this.speakingThreshold) {
      this.isSpeaking = true;
      this.silenceDuration = 0;
    } else if (volume < this.silenceThreshold) {
      this.silenceDuration += 16; // ~60fps

      if (this.silenceDuration > this.maxSilenceDuration) {
        this.isSpeaking = false;
      }
    }

    // Уведомляем об изменении состояния
    if (wasSpeaking !== this.isSpeaking) {
      this.onSpeakingChange?.(this.isSpeaking);
    }
  }

  // Получить текущий уровень громкости (0-255)
  getCurrentVolume(): number {
    if (!this.dataArray) return 0;

    let sum = 0;
    for (let i = 0; i < this.dataArray.length; i++) {
      sum += this.dataArray[i];
    }
    return sum / this.dataArray.length;
  }

  // Получить распределение частот
  getFrequencyData(): Uint8Array | null {
    if (!this.analyser || !this.dataArray) return null;

    const tempArray = new Uint8Array(this.analyser.frequencyBinCount);
    this.analyser.getByteFrequencyData(tempArray);
    return tempArray;
  }

  setSpeakingChangeCallback(callback: (speaking: boolean) => void): void {
    this.onSpeakingChange = callback;
  }

  setThresholds(silence: number, speaking: number): void {
    this.silenceThreshold = Math.max(0, Math.min(255, silence));
    this.speakingThreshold = Math.max(0, Math.min(255, speaking));

    // Убедимся, что speaking threshold выше silence threshold
    if (this.speakingThreshold <= this.silenceThreshold) {
      this.speakingThreshold = this.silenceThreshold + 10;
    }
  }

  // Установить максимальную длительность тишины
  setMaxSilenceDuration(duration: number): void {
    this.maxSilenceDuration = Math.max(100, duration); // Минимум 100мс
  }

  // Принудительно установить состояние речи
  setSpeakingState(speaking: boolean): void {
    const wasSpeaking = this.isSpeaking;
    this.isSpeaking = speaking;

    if (speaking) {
      this.silenceDuration = 0;
    }

    if (wasSpeaking !== this.isSpeaking) {
      this.onSpeakingChange?.(this.isSpeaking);
    }
  }

  // Получить текущее состояние
  isCurrentlySpeaking(): boolean {
    return this.isSpeaking;
  }

  // Получить длительность текущей тишины
  getSilenceDuration(): number {
    return this.silenceDuration;
  }

  // Перезапустить детектор с новым потоком
  restartWithNewStream(newStream: MediaStream): void {
    this.destroy();
    (this as any).stream = newStream; // Обходное решение для приватного поля
    this.setupAudioAnalysis();
  }

  destroy(): void {
    if (this.animationFrameId) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }

    if (this.audioContext) {
      this.audioContext.close().catch(console.error);
      this.audioContext = null;
    }

    this.analyser = null;
    this.dataArray = null;
    this.onSpeakingChange = null;
    this.isSpeaking = false;
    this.silenceDuration = 0;
  }
}