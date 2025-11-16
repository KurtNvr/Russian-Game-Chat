import React from 'react';
import { Button } from '@/components/ui/button';
import { Phone } from 'lucide-react';
import { callService } from '@/lib/webrtc/CallService';
import { useCallStore } from '@/stores/call-store';

interface FriendCallButtonProps {
    friendId: string;
    friendName: string;
    isOnline: boolean;
}

export const FriendCallButton: React.FC<FriendCallButtonProps> = ({
    friendId,
    friendName,
    isOnline
}) => {
    const { currentCall } = useCallStore();

    const handleCall = async () => {
        if (!isOnline) return;

        try {
            await callService.startCall(friendId, friendName);
        } catch (error) {
            console.error('Failed to start call:', error);
            // Можно добавить уведомление об ошибке
        }
    };

    const isCallingThisUser = currentCall?.friendId === friendId &&
                             (currentCall.status === 'calling' || currentCall.status === 'active');

    return (
        <Button
            onClick={handleCall}
            disabled={!isOnline || isCallingThisUser}
            variant="ghost"
            size="sm"
            className={`p-2 ${
                isCallingThisUser
                    ? 'text-green-400 bg-green-400/10'
                    : isOnline
                        ? 'text-blue-400 hover:text-blue-300 hover:bg-blue-400/10'
                        : 'text-gray-500 cursor-not-allowed'
            } transition-all duration-200`}
            title={
                isCallingThisUser
                    ? 'Уже звоним...'
                    : isOnline
                        ? `Позвонить ${friendName}`
                        : 'Пользователь не в сети'
            }
        >
            <Phone className={`w-4 h-4 ${isCallingThisUser ? 'animate-pulse' : ''}`} />
        </Button>
    );
};