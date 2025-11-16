'use client';

import { useToast } from '@/components/ui/use-toast';

export class CallNotificationService {
  private static instance: CallNotificationService;
  private audioContext: AudioContext | null = null;
  private ringtoneSource: AudioBufferSourceNode | null = null;
  private isRinging = false;
  private toast: any = null;

  private constructor() {
    // Инициализация toast будет происходить при первом использовании
  }

  static getInstance(): CallNotificationService {
    if (!CallNotificationService.instance) {
      CallNotificationService.instance = new CallNotificationService();
    }
    return CallNotificationService.instance;
  }

  // Инициализация toast (должна вызываться в клиентском компоненте)
  initializeToast(toastHook: any) {
    this.toast = toastHook;
  }

  // Уведомление о входящем звонке
  showIncomingCall(callerName: string, onAccept?: () => void, onDecline?: () => void): void {
    this.playRingtone();

    if (!this.toast) {
      console.warn('Toast not initialized, using fallback notification');
      this.showFallbackNotification(`📞 Входящий звонок от ${callerName}`, onAccept, onDecline);
      return;
    }

    this.toast({
      title: "📞 Входящий звонок",
      description: `${callerName} звонит вам`,
      duration: 30000, // 30 секунд
    });

    // Для кнопок используем простой alert/confirm как fallback
    setTimeout(() => {
      if (confirm(`${callerName} звонит вам. Принять звонок?`)) {
        this.stopRingtone();
        onAccept?.();
      } else {
        this.stopRingtone();
        onDecline?.();
      }
    }, 100);
  }

  // Уведомление об исходящем звонке
  showOutgoingCall(recipientName: string): void {
    if (!this.toast) {
      console.log(`📞 Звонок ${recipientName}...`);
      return;
    }

    this.toast({
      title: "📞 Исходящий звонок",
      description: `Звонок ${recipientName}...`,
      duration: 30000,
    });
  }

  // Уведомление о подключении звонка
  showCallConnected(userName: string): void {
    this.stopRingtone();

    if (!this.toast) {
      console.log(`✅ Звонок с ${userName} подключен`);
      return;
    }

    this.toast({
      title: "✅ Звонок подключен",
      description: `Разговор с ${userName}`,
      duration: 3000,
    });
  }

  // Уведомление об ошибке звонка
  showCallError(error: string): void {
    this.stopRingtone();

    if (!this.toast) {
      console.error(`❌ Ошибка звонка: ${error}`);
      return;
    }

    this.toast({
      title: "❌ Ошибка звонка",
      description: error,
      variant: "destructive",
      duration: 5000,
    });
  }

  // Уведомление о завершении звонка
  showCallEnded(callerName: string, duration?: number): void {
    this.stopRingtone();

    const durationText = duration ? ` (${this.formatDuration(duration)})` : '';

    if (!this.toast) {
      console.log(`📞 Звонок с ${callerName} завершен${durationText}`);
      return;
    }

    this.toast({
      title: "📞 Звонок завершен",
      description: `Разговор с ${callerName} завершен${durationText}`,
      duration: 3000,
    });
  }

  // Уведомление о отклонении звонка
  showCallRejected(callerName: string): void {
    this.stopRingtone();

    if (!this.toast) {
      console.log(`❌ ${callerName} отклонил ваш звонок`);
      return;
    }

    this.toast({
      title: "❌ Звонок отклонен",
      description: `${callerName} отклонил ваш звонок`,
      duration: 3000,
    });
  }

  // Уведомление о недоступности пользователя
  showUserUnavailable(userName: string): void {
    if (!this.toast) {
      console.log(`⏸️ ${userName} сейчас не доступен для звонков`);
      return;
    }

    this.toast({
      title: "⏸️ Пользователь недоступен",
      description: `${userName} сейчас не доступен для звонков`,
      duration: 3000,
    });
  }

  // Уведомление о пропущенном звонке
  showMissedCall(callerName: string): void {
    this.stopRingtone();

    if (!this.toast) {
      console.log(`❌ Пропущенный звонок от ${callerName}`);
      return;
    }

    this.toast({
      title: "❌ Пропущенный звонок",
      description: `${callerName} звонил вам`,
      duration: 5000,
    });
  }

  // Fallback уведомление когда toast не доступен
  private showFallbackNotification(message: string, onAccept?: () => void, onDecline?: () => void): void {
    if (typeof window === 'undefined') return;

    // Используем браузерные уведомления если доступны
    if ('Notification' in window && Notification.permission === 'granted') {
      const notification = new Notification('Russian Game Chat', {
        body: message,
        icon: '/favicon.ico',
        requireInteraction: true
      });

      notification.onclick = () => {
        if (confirm(`${message}. Принять звонок?`)) {
          this.stopRingtone();
          onAccept?.();
        } else {
          this.stopRingtone();
          onDecline?.();
        }
        notification.close();
      };
    } else {
      // Используем простой confirm
      setTimeout(() => {
        if (confirm(`${message}. Принять звонок?`)) {
          this.stopRingtone();
          onAccept?.();
        } else {
          this.stopRingtone();
          onDecline?.();
        }
      }, 100);
    }
  }

  // Воспроизведение рингтона
  private async playRingtone(): Promise<void> {
    if (this.isRinging || typeof window === 'undefined') return;

    try {
      this.audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
      this.isRinging = true;

      const createBeep = (frequency: number, duration: number) => {
        return new Promise<void>((resolve) => {
          const oscillator = this.audioContext!.createOscillator();
          const gainNode = this.audioContext!.createGain();

          oscillator.connect(gainNode);
          gainNode.connect(this.audioContext!.destination);

          oscillator.frequency.value = frequency;
          oscillator.type = 'sine';

          gainNode.gain.setValueAtTime(0.1, this.audioContext!.currentTime);
          gainNode.gain.exponentialRampToValueAtTime(0.01, this.audioContext!.currentTime + duration);

          oscillator.start(this.audioContext!.currentTime);
          oscillator.stop(this.audioContext!.currentTime + duration);

          oscillator.onended = () => resolve();
        });
      };

      // Цикл рингтона (бип-бип-пауза)
      const ringtoneLoop = async () => {
        while (this.isRinging) {
          await createBeep(800, 0.3);
          await createBeep(800, 0.3);
          await new Promise(resolve => setTimeout(resolve, 1000)); // Пауза
        }
      };

      ringtoneLoop().catch(console.error);

    } catch (error) {
      console.error('Error playing ringtone:', error);
      this.isRinging = false;
    }
  }

  // Остановка рингтона
  private stopRingtone(): void {
    this.isRinging = false;

    if (this.ringtoneSource) {
      try {
        this.ringtoneSource.stop();
      } catch (e) {
        // Игнорируем ошибки при остановке
      }
      this.ringtoneSource = null;
    }

    if (this.audioContext) {
      this.audioContext.close().catch(console.error);
      this.audioContext = null;
    }
  }

  // Форматирование длительности
  private formatDuration(ms: number): string {
    const totalSeconds = Math.floor(ms / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;

    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  }

  // Уведомление о проблемах с медиа-устройствами
  showMediaDeviceError(error: Error): void {
    if (!this.toast) {
      console.error('🎤 Проблема с доступом к медиа:', error.message);
      return;
    }

    this.toast({
      title: "🎤 Проблема с доступом к медиа",
      description: "Проверьте разрешения для микрофона и камеры",
      variant: "destructive",
      duration: 5000,
    });
  }

  // Уведомление о проблемах с сетью
  showNetworkError(): void {
    if (!this.toast) {
      console.error('🌐 Проблемы с сетью');
      return;
    }

    this.toast({
      title: "🌐 Проблемы с сетью",
      description: "Проверьте подключение к интернету",
      variant: "destructive",
      duration: 5000,
    });
  }

  // Уведомление о проблемах с WebRTC
  showWebRTCError(error: string): void {
    if (!this.toast) {
      console.error('🔌 Проблема с соединением:', error);
      return;
    }

    this.toast({
      title: "🔌 Проблема с соединением",
      description: error,
      variant: "destructive",
      duration: 5000,
    });
  }

  // Очистка ресурсов
  cleanup(): void {
    this.stopRingtone();
  }
}

export const callNotificationService = CallNotificationService.getInstance();