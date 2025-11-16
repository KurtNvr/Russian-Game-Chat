'use client';

import React from 'react';
import { useCallStore } from '@/stores/call-store';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Phone, PhoneOff, Clock, Calendar, Trash2 } from 'lucide-react';

export const CallHistory: React.FC = () => {
    const { callHistory, clearCallHistory } = useCallStore();

    const formatDate = (timestamp: number) => {
        return new Date(timestamp).toLocaleDateString('ru-RU', {
            day: '2-digit',
            month: '2-digit',
            year: 'numeric'
        });
    };

    const formatTime = (timestamp: number) => {
        return new Date(timestamp).toLocaleTimeString('ru-RU', {
            hour: '2-digit',
            minute: '2-digit'
        });
    };

    const formatDuration = (duration: number) => {
        const seconds = Math.floor(duration / 1000);
        const minutes = Math.floor(seconds / 60);
        const remainingSeconds = seconds % 60;

        if (minutes === 0) {
            return `${remainingSeconds}сек`;
        }
        return `${minutes}мин ${remainingSeconds.toString().padStart(2, '0')}сек`;
    };

    const getCallIcon = (initiated: boolean, status: string) => {
        if (status === 'rejected') {
            return <PhoneOff className="w-4 h-4 text-red-500" />;
        }
        return initiated
            ? <Phone className="w-4 h-4 text-blue-500" />
            : <Phone className="w-4 h-4 text-green-500 transform rotate-135" />;
    };

    const getCallStatusText = (initiated: boolean, status: string) => {
        if (status === 'rejected') {
            return 'Отклонен';
        }
        if (status === 'ended') {
            return initiated ? 'Исходящий' : 'Входящий';
        }
        return initiated ? 'Исходящий' : 'Входящий';
    };

    const getCallStatusColor = (status: string) => {
        switch (status) {
            case 'ended':
                return 'text-green-400';
            case 'rejected':
                return 'text-red-400';
            case 'missed':
                return 'text-yellow-400';
            default:
                return 'text-gray-400';
        }
    };

    if (callHistory.length === 0) {
        return (
            <Card className="p-6 bg-gray-900 border-gray-700">
                <div className="text-center text-gray-400">
                    <Phone className="w-12 h-12 mx-auto mb-4 opacity-50" />
                    <h3 className="text-lg font-semibold mb-2">История звонков пуста</h3>
                    <p className="text-sm">Здесь будут отображаться ваши последние звонки</p>
                </div>
            </Card>
        );
    }

    return (
        <Card className="bg-gray-900 border-gray-700">
            <div className="p-4 border-b border-gray-700 flex justify-between items-center">
                <h3 className="text-lg font-semibold text-white">История звонков</h3>
                <Button
                    onClick={clearCallHistory}
                    variant="ghost"
                    size="sm"
                    className="text-gray-400 hover:text-red-400 hover:bg-red-400/10"
                    title="Очистить историю"
                >
                    <Trash2 className="w-4 h-4" />
                </Button>
            </div>

            <ScrollArea className="h-80">
                <div className="p-2 space-y-2">
                    {callHistory.map((call) => (
                        <div
                            key={call.id}
                            className="flex items-center p-3 rounded-lg bg-gray-800/50 hover:bg-gray-700/50 transition-colors"
                        >
                            <div className="flex-shrink-0 mr-3">
                                {getCallIcon(call.initiated, call.status)}
                            </div>

                            <div className="flex-1 min-w-0">
                                <div className="flex items-center justify-between mb-1">
                                    <span className="text-white font-medium truncate">
                                        {call.friendName}
                                    </span>
                                    <span className={`text-xs font-medium ${getCallStatusColor(call.status)}`}>
                                        {getCallStatusText(call.initiated, call.status)}
                                    </span>
                                </div>

                                <div className="flex items-center justify-between text-xs text-gray-400">
                                    <div className="flex items-center space-x-4">
                                        <div className="flex items-center space-x-1">
                                            <Calendar className="w-3 h-3" />
                                            <span>{formatDate(call.startTime)}</span>
                                        </div>
                                        <div className="flex items-center space-x-1">
                                            <Clock className="w-3 h-3" />
                                            <span>{formatTime(call.startTime)}</span>
                                        </div>
                                    </div>

                                    {call.status === 'ended' && call.duration > 0 && (
                                        <span className="font-mono text-green-400">
                                            {formatDuration(call.duration)}
                                        </span>
                                    )}
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            </ScrollArea>

            <div className="p-3 border-t border-gray-700 text-center text-xs text-gray-500">
                Показано {callHistory.length} из 50 последних звонков
            </div>
        </Card>
    );
};