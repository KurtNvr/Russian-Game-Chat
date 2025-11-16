import { EventEmitter } from 'events';
import { signalingService } from './SignalingService';
import { useCallStore } from '@/stores/call-store';
import { useAuthStore } from '@/stores/auth-store';
import { callNotificationService } from './CallNotificationService';
import { getRTCConfiguration } from './config';

export interface CallOffer {
    offer: RTCSessionDescriptionInit;
    callerId: string;
    callerName: string;
    callId: string;
}

export interface CallAnswer {
    answer: RTCSessionDescriptionInit;
    callId: string;
}

export interface IceCandidate {
    candidate: RTCIceCandidateInit;
    callId: string;
}

export class CallService extends EventEmitter {
    private peerConnection: RTCPeerConnection | null = null;
    private localStream: MediaStream | null = null;
    private remoteStream: MediaStream | null = null;
    private currentCallId: string | null = null;
    private connectionTimeout: NodeJS.Timeout | null = null;
    private iceGatheringTimeout: NodeJS.Timeout | null = null;

    constructor() {
        super();
        this.setupSignalingHandlers();
        console.log('[CallService] Initialized');
    }

    // Инициализация звонка
    async startCall(friendId: string, friendName: string): Promise<void> {
        try {
            const authStore = useAuthStore.getState();
            if (!authStore.user) {
                throw new Error('User not authenticated');
            }

            console.log(`[CallService] Starting call to ${friendName} (${friendId})`);

            // Проверяем доступность медиа-устройств
            await this.checkMediaPermissions();

            // Получаем медиа потоки
            this.localStream = await this.getUserMediaWithFallback();
            console.log('[CallService] Local media stream acquired');

            // Создаем PeerConnection напрямую
            this.peerConnection = new RTCPeerConnection(getRTCConfiguration());
            this.setupPeerConnectionListeners();

            // Добавляем локальные треки
            this.localStream.getTracks().forEach(track => {
                this.peerConnection!.addTrack(track, this.localStream!);
            });
            console.log('[CallService] Local tracks added to peer connection');

            // Устанавливаем таймаут для установления соединения
            this.setConnectionTimeout(30000);

            // Создаем offer
            const offer = await this.peerConnection.createOffer({
                offerToReceiveAudio: true,
                offerToReceiveVideo: false
            });
            await this.peerConnection.setLocalDescription(offer);
            console.log('[CallService] Offer created and set as local description');

            // Генерируем ID звонка
            this.currentCallId = this.generateCallId();

            // Отправляем offer через signaling
            signalingService.sendCallOffer({
                targetUserId: friendId,
                offer: offer,
                callId: this.currentCallId
            });
            console.log('[CallService] Call offer sent via signaling');

            // Обновляем состояние
            useCallStore.getState().setCallState({
                callId: this.currentCallId,
                friendId,
                friendName,
                status: 'calling',
                isInitiator: true,
                localStream: this.localStream,
                remoteStream: null,
                startTime: Date.now()
            });

            // Показываем уведомление
            callNotificationService.showOutgoingCall(friendName);

            console.log(`[CallService] Call started successfully to ${friendName}`);

        } catch (error) {
            console.error('[CallService] Error starting call:', error);
            this.handleCallError(error as Error, 'start');
            throw error;
        }
    }

    // Принятие входящего звонка
    async acceptCall(callId: string, offer: RTCSessionDescriptionInit): Promise<void> {
        try {
            const callState = useCallStore.getState().currentCall;
            if (!callState) {
                throw new Error('No active call found');
            }

            console.log(`[CallService] Accepting call from ${callState.friendName}`);

            // Проверяем доступность медиа-устройств
            await this.checkMediaPermissions();

            // Получаем медиа потоки
            this.localStream = await this.getUserMediaWithFallback();
            console.log('[CallService] Local media stream acquired for call acceptance');

            // Создаем PeerConnection
            this.peerConnection = new RTCPeerConnection(getRTCConfiguration());
            this.setupPeerConnectionListeners();

            // Добавляем локальные треки
            this.localStream.getTracks().forEach(track => {
                this.peerConnection!.addTrack(track, this.localStream!);
            });

            // Устанавливаем удаленное описание (offer от звонящего)
            await this.peerConnection.setRemoteDescription(new RTCSessionDescription(offer));
            console.log('[CallService] Remote description set');

            // Создаем answer
            const answer = await this.peerConnection.createAnswer({
                offerToReceiveAudio: true,
                offerToReceiveVideo: false
            });
            await this.peerConnection.setLocalDescription(answer);
            console.log('[CallService] Answer created and set as local description');

            this.currentCallId = callId;

            // Устанавливаем таймаут
            this.setConnectionTimeout(30000);

            // Отправляем answer
            signalingService.sendCallAnswer({
                targetUserId: callState.friendId!,
                answer: answer,
                callId: this.currentCallId
            });

            // Отправляем подтверждение принятия
            signalingService.sendCallAccept({
                targetUserId: callState.friendId!,
                callId: this.currentCallId
            });

            // Обновляем состояние
            useCallStore.getState().updateCallState({
                status: 'active',
                localStream: this.localStream,
                isInitiator: false,
                startTime: Date.now()
            });

            // Показываем уведомление
            callNotificationService.showCallConnected(callState.friendName!);

            console.log(`[CallService] Call accepted from ${callState.friendName}`);

        } catch (error) {
            console.error('[CallService] Error accepting call:', error);
            this.handleCallError(error as Error, 'accept');
            throw error;
        }
    }

    // Отклонение звонка
    rejectCall(callId: string, reason?: string): void {
        const callState = useCallStore.getState().currentCall;
        if (callState) {
            console.log(`[CallService] Rejecting call from ${callState.friendName}`);

            signalingService.sendCallReject({
                callId,
                targetUserId: callState.friendId!,
                reason: reason || 'Call rejected'
            });

            if (reason?.includes('busy')) {
                callNotificationService.showUserUnavailable(callState.friendName!);
            } else {
                callNotificationService.showCallRejected(callState.friendName!);
            }
        }
        this.cleanup();
    }

    // Завершение звонка
    endCall(): void {
        console.log('[CallService] Ending call');

        if (this.currentCallId) {
            const callState = useCallStore.getState().currentCall;
            if (callState) {
                signalingService.sendCallEnd({
                    callId: this.currentCallId,
                    targetUserId: callState.friendId!
                });

                const duration = useCallStore.getState().getCallDuration();
                callNotificationService.showCallEnded(callState.friendName!, duration);
            }
        }
        this.cleanup();
    }

    // Переключение микрофона
    toggleMicrophone(): boolean {
        if (this.localStream) {
            const audioTrack = this.localStream.getAudioTracks()[0];
            if (audioTrack) {
                audioTrack.enabled = !audioTrack.enabled;
                const newState = audioTrack.enabled;
                console.log(`[CallService] Microphone ${newState ? 'enabled' : 'disabled'}`);
                return newState;
            }
        }
        return false;
    }

    // Переключение звука
    toggleAudio(): boolean {
        const callState = useCallStore.getState().currentCall;
        if (callState?.remoteStream) {
            const audioTrack = callState.remoteStream.getAudioTracks()[0];
            if (audioTrack) {
                audioTrack.enabled = !audioTrack.enabled;
                const newState = audioTrack.enabled;
                console.log(`[CallService] Audio ${newState ? 'enabled' : 'disabled'}`);
                return newState;
            }
        }
        return false;
    }

    // Получение статистики звонка
    async getCallStats(): Promise<RTCStatsReport | null> {
        if (this.peerConnection) {
            return await this.peerConnection.getStats();
        }
        return null;
    }

    // ========== ПРИВАТНЫЕ МЕТОДЫ ==========

    private setupPeerConnectionListeners(): void {
        if (!this.peerConnection) return;

        // Обработка ICE кандидатов
        this.peerConnection.onicecandidate = (event) => {
            if (event.candidate && this.currentCallId) {
                console.log('[CallService] New ICE candidate generated');
                const callState = useCallStore.getState().currentCall;
                if (callState) {
                    signalingService.sendIceCandidateCall({
                        callId: this.currentCallId,
                        candidate: event.candidate.toJSON(),
                        targetUserId: callState.friendId!
                    });
                }
            } else if (!event.candidate) {
                console.log('[CallService] ICE gathering complete');
            }
        };

        // Обработка входящих потоков
        this.peerConnection.ontrack = (event) => {
            console.log('[CallService] Remote track received');
            this.remoteStream = event.streams[0];

            useCallStore.getState().updateCallState({
                remoteStream: this.remoteStream
            });

            this.emit('remote-stream-added', this.remoteStream);
            console.log('[CallService] Remote stream added to state');
        };

        // Отслеживание состояния соединения
        this.peerConnection.onconnectionstatechange = () => {
            const state = this.peerConnection?.connectionState;
            console.log(`[CallService] PeerConnection state: ${state}`);

            switch (state) {
                case 'connected':
                    console.log('[CallService] PeerConnection connected successfully');
                    this.clearConnectionTimeout();
                    break;
                case 'disconnected':
                    console.log('[CallService] PeerConnection disconnected');
                    break;
                case 'failed':
                    console.error('[CallService] PeerConnection failed');
                    this.handleCallError(new Error('Peer connection failed'), 'general');
                    break;
                case 'closed':
                    console.log('[CallService] PeerConnection closed');
                    break;
            }
        };

        // Отслеживание состояния ICE соединения
        this.peerConnection.oniceconnectionstatechange = () => {
            const state = this.peerConnection?.iceConnectionState;
            console.log(`[CallService] ICE connection state: ${state}`);

            switch (state) {
                case 'connected':
                case 'completed':
                    console.log('[CallService] ICE connection established');
                    this.clearConnectionTimeout();
                    break;
                case 'disconnected':
                    console.warn('[CallService] ICE connection disconnected');
                    break;
                case 'failed':
                    console.error('[CallService] ICE connection failed');
                    this.handleCallError(new Error('ICE connection failed'), 'general');
                    break;
                case 'closed':
                    console.log('[CallService] ICE connection closed');
                    break;
            }
        };

        // Отслеживание состояния signaling
        this.peerConnection.onsignalingstatechange = () => {
            console.log(`[CallService] Signaling state: ${this.peerConnection?.signalingState}`);
        };
    }

    private setupSignalingHandlers(): void {
        // Входящий звонок
        signalingService.on('incoming-call', (data: any) => {
            console.log(`[CallService] Incoming call from ${data.from}`);

            useCallStore.getState().setCallState({
                callId: data.callId,
                friendId: data.from,
                friendName: data.callerName || 'Unknown',
                status: 'incoming',
                isInitiator: false,
                localStream: null,
                remoteStream: null,
                offer: data.offer
            });

            callNotificationService.showIncomingCall(
                data.callerName || 'Unknown',
                () => this.acceptCall(data.callId, data.offer),
                () => this.rejectCall(data.callId, 'User rejected')
            );
        });

        // Звонок принят
        signalingService.on('call-accepted', (data: any) => {
            console.log(`[CallService] Call accepted by ${data.from}`);

            if (this.peerConnection && data.answer) {
                this.peerConnection.setRemoteDescription(new RTCSessionDescription(data.answer))
                    .then(() => {
                        useCallStore.getState().updateCallState({
                            status: 'active'
                        });
                        console.log('[CallService] Remote answer set successfully');
                    })
                    .catch(error => {
                        console.error('[CallService] Error setting remote description:', error);
                        this.handleCallError(error, 'general');
                    });
            }
        });

        // Звонок отклонен
        signalingService.on('call-rejected', (data: any) => {
            console.log(`[CallService] Call rejected by ${data.from}`);

            useCallStore.getState().updateCallState({
                status: 'rejected'
            });

            callNotificationService.showCallRejected(
                useCallStore.getState().currentCall?.friendName || 'Unknown'
            );

            setTimeout(() => {
                this.cleanup();
            }, 3000);
        });

        // Звонок завершен
        signalingService.on('call-ended', (data: any) => {
            console.log(`[CallService] Call ended by ${data.from}`);

            useCallStore.getState().updateCallState({
                status: 'ended'
            });

            const duration = useCallStore.getState().getCallDuration();
            callNotificationService.showCallEnded(
                useCallStore.getState().currentCall?.friendName || 'Unknown',
                duration
            );

            setTimeout(() => {
                this.cleanup();
            }, 3000);
        });

        // ICE кандидат
        signalingService.on('ice-candidate', (data: any) => {
            if (this.peerConnection && data.candidate) {
                console.log('[CallService] Adding remote ICE candidate');
                this.peerConnection.addIceCandidate(new RTCIceCandidate(data.candidate))
                    .catch(error => {
                        console.error('[CallService] Error adding ICE candidate:', error);
                    });
            }
        });

        // Ошибка звонка
        signalingService.on('call-error', (data: any) => {
            console.error(`[CallService] Call error: ${data.error}`);
            this.handleCallError(new Error(data.error), 'general');
        });
    }

    private async checkMediaPermissions(): Promise<void> {
        try {
            const devices = await navigator.mediaDevices.enumerateDevices();
            const audioDevices = devices.filter(device => device.kind === 'audioinput');

            if (audioDevices.length === 0) {
                throw new Error('No audio devices found');
            }

            // Проверяем разрешения
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            stream.getTracks().forEach(track => track.stop());

            console.log('[CallService] Media permissions granted');

        } catch (error) {
            throw new Error('Media permissions not granted');
        }
    }

    private async getUserMediaWithFallback(): Promise<MediaStream> {
        try {
            return await navigator.mediaDevices.getUserMedia({
                audio: {
                    echoCancellation: true,
                    noiseSuppression: true,
                    autoGainControl: true,
                    channelCount: 1,
                    sampleRate: 48000
                },
                video: false
            });
        } catch (error) {
            console.warn('[CallService] Fallback to basic audio constraints');
            // Пробуем базовые настройки
            return await navigator.mediaDevices.getUserMedia({
                audio: true,
                video: false
            });
        }
    }

    private handleCallError(error: Error, context: 'start' | 'accept' | 'general'): void {
        console.error(`[CallService] Call error in ${context}:`, error);

        let errorMessage = 'Произошла ошибка при звонке';

        if (error.name === 'NotAllowedError') {
            errorMessage = 'Доступ к микрофону запрещен. Пожалуйста, предоставьте разрешение.';
            callNotificationService.showMediaDeviceError(error);
        } else if (error.name === 'NotFoundError') {
            errorMessage = 'Микрофон не найден. Проверьте подключение устройства.';
            callNotificationService.showMediaDeviceError(error);
        } else if (error.name === 'NotReadableError') {
            errorMessage = 'Не удалось получить доступ к микрофону. Устройство может быть занято.';
            callNotificationService.showMediaDeviceError(error);
        } else if (error.message.includes('network') || error.message.includes('connection')) {
            errorMessage = 'Проблемы с сетью. Проверьте подключение к интернету.';
            callNotificationService.showNetworkError();
        } else {
            callNotificationService.showCallError(error.message);
        }

        // Уведомляем через события
        this.emit('call-error', { error: errorMessage, context });

        // Завершаем звонок при ошибках инициализации
        if (context === 'start' || context === 'accept') {
            this.cleanup();
        }
    }

    private setConnectionTimeout(timeout: number): void {
        this.clearConnectionTimeout();
        this.connectionTimeout = setTimeout(() => {
            if (this.peerConnection?.iceConnectionState !== 'connected' &&
                this.peerConnection?.iceConnectionState !== 'completed') {
                console.error('[CallService] Connection timeout');
                this.handleCallError(
                    new Error('Connection timeout: Failed to establish call connection'),
                    'general'
                );
            }
        }, timeout);
    }

    private clearConnectionTimeout(): void {
        if (this.connectionTimeout) {
            clearTimeout(this.connectionTimeout);
            this.connectionTimeout = null;
        }
    }

    private generateCallId(): string {
        return `call_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    }

    private cleanup(): void {
        console.log('[CallService] Cleaning up call resources');

        this.clearConnectionTimeout();

        // Останавливаем локальные треки
        if (this.localStream) {
            this.localStream.getTracks().forEach(track => {
                track.stop();
            });
            this.localStream = null;
        }

        // Закрываем PeerConnection
        if (this.peerConnection) {
            this.peerConnection.close();
            this.peerConnection = null;
        }

        this.currentCallId = null;
        this.remoteStream = null;

        // Сбрасываем состояние через 2 секунды (дает время для уведомлений)
        setTimeout(() => {
            useCallStore.getState().resetCall();
            console.log('[CallService] Call state reset');
        }, 2000);
    }
}

// Глобальный экземпляр сервиса
export const callService = new CallService();