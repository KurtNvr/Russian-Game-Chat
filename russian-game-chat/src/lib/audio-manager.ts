export class AudioManager {
  private context: AudioContext | null = null;
  private sounds: Map<string, AudioBuffer> = new Map();
  private isInitialized = false;

  async initialize(): Promise<boolean> {
    if (this.isInitialized) return true;

    try {
      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      this.context = new AudioContextClass();

      if (this.context.state === 'suspended') {
        await this.context.resume();
      }

      // Предзагружаем базовые звуки
      await this.preloadSounds();

      this.isInitialized = true;
      console.log('✅ Audio Manager initialized successfully');
      return true;
    } catch (error) {
      console.error('❌ Failed to initialize Audio Manager:', error);
      return false;
    }
  }

  private async preloadSounds(): Promise<void> {
    const soundDefinitions = [
      { name: 'message', frequency: 800, duration: 0.2 },
      { name: 'friend_request', frequency: 600, duration: 0.3 },
      { name: 'call', frequency: 400, duration: 0.5 },
      { name: 'mention', frequency: 900, duration: 0.25 },
      { name: 'join', frequency: 500, duration: 0.15 },
      { name: 'leave', frequency: 300, duration: 0.15 },
      { name: 'error', frequency: 200, duration: 0.5 }
    ];

    for (const def of soundDefinitions) {
      const buffer = await this.generateSound(def.frequency, def.duration);
      this.sounds.set(def.name, buffer);
    }
  }

  private async generateSound(frequency: number, duration: number): Promise<AudioBuffer> {
    if (!this.context) throw new Error('AudioContext not initialized');

    const sampleRate = this.context.sampleRate;
    const frameCount = duration * sampleRate;
    const buffer = this.context.createBuffer(1, frameCount, sampleRate);
    const data = buffer.getChannelData(0);

    for (let i = 0; i < frameCount; i++) {
      const t = i / sampleRate;
      // Плавная envelope для избежания кликов
      const envelope = Math.min(1, t * 10) * Math.max(0, 1 - (t / duration) * 2);
      data[i] = Math.sin(2 * Math.PI * frequency * t) * envelope * 0.3;
    }

    return buffer;
  }

  async playSound(soundName: string, volume: number = 0.3): Promise<void> {
    if (!this.isInitialized || !this.context) {
      console.warn('🔇 Audio Manager not initialized');
      return;
    }

    try {
      const buffer = this.sounds.get(soundName);
      if (!buffer) {
        console.warn(`🔇 Sound not found: ${soundName}`);
        return;
      }

      const source = this.context.createBufferSource();
      const gainNode = this.context.createGain();

      source.buffer = buffer;
      source.connect(gainNode);
      gainNode.connect(this.context.destination);

      gainNode.gain.value = volume;
      source.start(0);

      // Очистка после воспроизведения
      source.onended = () => {
        source.disconnect();
        gainNode.disconnect();
      };

    } catch (error) {
      console.error('❌ Error playing sound:', error);
    }
  }

  async playCustomSound(frequency: number, duration: number, volume: number = 0.3): Promise<void> {
    if (!this.isInitialized || !this.context) {
      return;
    }

    try {
      const buffer = await this.generateSound(frequency, duration);
      const source = this.context.createBufferSource();
      const gainNode = this.context.createGain();

      source.buffer = buffer;
      source.connect(gainNode);
      gainNode.connect(this.context.destination);

      gainNode.gain.value = volume;
      source.start(0);

      source.onended = () => {
        source.disconnect();
        gainNode.disconnect();
      };

    } catch (error) {
      console.error('❌ Error playing custom sound:', error);
    }
  }

  setVolume(volume: number): void {
    // Глобальная громкость может быть реализована через Master Gain Node
    console.log('🔊 Global volume set to:', volume);
  }

  async suspend(): Promise<void> {
    if (this.context && this.context.state === 'running') {
      await this.context.suspend();
    }
  }

  async resume(): Promise<void> {
    if (this.context && this.context.state === 'suspended') {
      await this.context.resume();
    }
  }

  getState(): string {
    return this.context?.state || 'closed';
  }

  isReady(): boolean {
    return this.isInitialized;
  }
}

export const audioManager = new AudioManager();