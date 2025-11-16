'use client';

import React, { useEffect, useState } from 'react';
import { useCallStore } from '@/stores/call-store';
import { callService } from '@/lib/webrtc/CallService';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Avatar } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { useCallNotifications } from '@/hooks/useCallNotifications';
import { Phone, PhoneOff, Mic, MicOff, Volume2, VolumeX, User } from 'lucide-react';

export const CallInterface: React.FC = () => {
    const { currentCall, updateCallState } = useCallStore();
    const [isMicMuted, setIsMicMuted] = useState(false);
    const [isAudioMuted, setIsAudioMuted] = useState(false);
    const [callDuration, setCallDuration] = useState(0);
    const callNotifications = useCallNotifications();

    // Таймер длительности звонка
    useEffect(() => {
        let interval: NodeJS.Timeout;
        if (currentCall?.status === 'active') {
            interval = setInterval(() => {
                setCallDuration(Math.floor((Date.now() - (currentCall.startTime || Date.now())) / 1000));
            }, 1000);
        } else {
            setCallDuration(0);
        }
        return () => clearInterval(interval);
    }, [currentCall?.status, currentCall?.startTime]);

    if (!currentCall || currentCall.status === 'idle') {
        return null;
    }

    const handleAcceptCall = () => {
        if (currentCall.offer) {
            callService.acceptCall(currentCall.callId!, currentCall.offer);
        }
    };

    const handleRejectCall = () => {
        callService.rejectCall(currentCall.callId!);
    };

    const handleEndCall = () => {
        callService.endCall();
    };

    const handleToggleMic = () => {
        const newState = callService.toggleMicrophone();
        setIsMicMuted(!newState);
    };

    const handleToggleAudio = () => {
        const newState = callService.toggleAudio();
        setIsAudioMuted(!newState);
    };

    const formatDuration = (seconds: number) => {
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    };

    const getStatusText = () => {
        switch (currentCall.status) {
            case 'incoming':
                return 'Входящий звонок';
            case 'calling':
                return 'Звоним...';
            case 'active':
                return formatDuration(callDuration);
            case 'ended':
                return 'Звонок завершен';
            case 'rejected':
                return 'Звонок отклонен';
            default:
                return '';
        }
    };

    const getStatusColor = () => {
        switch (currentCall.status) {
            case 'active':
                return 'text-green-400';
            case 'calling':
            case 'incoming':
                return 'text-yellow-400';
            case 'ended':
                return 'text-gray-400';
            case 'rejected':
                return 'text-red-400';
            default:
                return 'text-gray-400';
        }
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm">
            <Card className="w-96 p-6 bg-gray-900 border-gray-700 shadow-2xl">
                {/* Информация о звонке */}
                <div className="text-center mb-6">
                    <div className="relative inline-block mb-4">
                        <Avatar
                            src={`/api/avatar/${currentCall.friendId}`}
                            fallback={currentCall.friendName?.[0] || 'U'}
                            className="w-20 h-20 border-2 border-blue-500"
                        />
                        {currentCall.status === 'active' && (
                            <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-green-500 rounded-full border-2 border-gray-900"></div>
                        )}
                    </div>

                    <h3 className="text-xl font-semibold text-white mb-2">
                        {currentCall.friendName}
                    </h3>

                    <div className={`text-lg font-mono ${getStatusColor()}`}>
                        {getStatusText()}
                    </div>
                </div>

                {/* Кнопки управления */}
                <div className="flex justify-center space-x-4">
                    {currentCall.status === 'incoming' && (
                        <>
                            <Button
                                onClick={handleAcceptCall}
                                className="bg-green-500 hover:bg-green-600 text-white rounded-full p-4 transition-all duration-200"
                                size="lg"
                            >
                                <Phone className="w-6 h-6" />
                            </Button>
                            <Button
                                onClick={handleRejectCall}
                                className="bg-red-500 hover:bg-red-600 text-white rounded-full p-4 transition-all duration-200"
                                size="lg"
                            >
                                <PhoneOff className="w-6 h-6" />
                            </Button>
                        </>
                    )}

                    {currentCall.status === 'calling' && (
                        <Button
                            onClick={handleEndCall}
                            className="bg-red-500 hover:bg-red-600 text-white rounded-full p-4 transition-all duration-200"
                            size="lg"
                        >
                            <PhoneOff className="w-6 h-6" />
                        </Button>
                    )}

                    {currentCall.status === 'active' && (
                        <>
                            <Button
                                onClick={handleToggleMic}
                                variant={isMicMuted ? "destructive" : "secondary"}
                                className="rounded-full p-3 transition-all duration-200"
                                size="lg"
                            >
                                {isMicMuted ? (
                                    <MicOff className="w-5 h-5" />
                                ) : (
                                    <Mic className="w-5 h-5" />
                                )}
                            </Button>
                            <Button
                                onClick={handleEndCall}
                                className="bg-red-500 hover:bg-red-600 text-white rounded-full p-4 transition-all duration-200"
                                size="lg"
                            >
                                <PhoneOff className="w-6 h-6" />
                            </Button>
                            <Button
                                onClick={handleToggleAudio}
                                variant={isAudioMuted ? "destructive" : "secondary"}
                                className="rounded-full p-3 transition-all duration-200"
                                size="lg"
                            >
                                {isAudioMuted ? (
                                    <VolumeX className="w-5 h-5" />
                                ) : (
                                    <Volume2 className="w-5 h-5" />
                                )}
                            </Button>
                        </>
                    )}

                    {(currentCall.status === 'ended' || currentCall.status === 'rejected') && (
                        <Button
                            onClick={() => useCallStore.getState().resetCall()}
                            className="bg-gray-600 hover:bg-gray-700 text-white rounded-full px-6"
                        >
                            Закрыть
                        </Button>
                    )}
                </div>

                {/* Индикаторы состояния */}
                {currentCall.status === 'active' && (
                    <div className="mt-6 space-y-3 text-sm">
                        <div className={`flex items-center justify-center space-x-2 ${isMicMuted ? 'text-red-400' : 'text-green-400'}`}>
                            <Mic className="w-4 h-4" />
                            <span>{isMicMuted ? 'Микрофон выключен' : 'Микрофон активен'}</span>
                        </div>
                        <div className={`flex items-center justify-center space-x-2 ${isAudioMuted ? 'text-red-400' : 'text-green-400'}`}>
                            <Volume2 className="w-4 h-4" />
                            <span>{isAudioMuted ? 'Звук выключен' : 'Звук активен'}</span>
                        </div>
                        {currentCall.remoteStream && (
                            <div className="text-blue-400 flex items-center justify-center space-x-2">
                                <User className="w-4 h-4" />
                                <span>Соединение установлено</span>
                            </div>
                        )}
                    </div>
                )}
            </Card>
        </div>
    );
};