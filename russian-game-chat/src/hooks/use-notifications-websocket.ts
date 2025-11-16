import { useEffect } from 'react';
import { useWebSocket } from '@/hooks/use-websocket';
import { useNotification } from '@/stores/notification-store';
import { NotificationData } from '@/types/notifications';

export const useNotificationsWebSocket = () => {
  const { lastMessage } = useWebSocket();
  const {
    notifyPrivateMessage,
    notifyFriendRequest,
    notifyFriendRequestAccepted,
    notifyVoiceCall,
    notifyMention,
    notifyVoiceUserJoined,
    notifyVoiceUserLeft
  } = useNotification();

  useEffect(() => {
    if (!lastMessage) return;

    try {
      const messageData = typeof lastMessage === 'string'
        ? JSON.parse(lastMessage)
        : lastMessage;

      console.log('🔔 WebSocket notification received:', messageData);

      const data: NotificationData = {
        userId: messageData.userId,
        username: messageData.username,
        avatar: messageData.avatar,
        messageId: messageData.messageId,
        channelId: messageData.channelId,
        serverId: messageData.serverId,
        callId: messageData.callId,
        roomId: messageData.roomId,
        friendRequestId: messageData.friendRequestId,
        inviteCode: messageData.inviteCode,
        serverName: messageData.serverName
      };

      switch (messageData.type) {
        case 'NEW_PRIVATE_MESSAGE':
          notifyPrivateMessage(
            messageData.senderUsername,
            messageData.content,
            { ...data, userId: messageData.senderId }
          );
          break;

        case 'FRIEND_REQUEST_RECEIVED':
          notifyFriendRequest(
            messageData.senderUsername,
            { ...data, friendRequestId: messageData.requestId }
          );
          break;

        case 'FRIEND_REQUEST_ACCEPTED':
          notifyFriendRequestAccepted(
            messageData.acceptorUsername,
            { ...data, friendRequestId: messageData.requestId }
          );
          break;

        case 'VOICE_CALL_INCOMING':
          notifyVoiceCall(
            messageData.callerUsername,
            { ...data, callId: messageData.callId, roomId: messageData.roomId }
          );
          break;

        case 'USER_MENTION':
          notifyMention(
            messageData.mentionedByUsername,
            messageData.channelName,
            {
              ...data,
              userId: messageData.mentionedById,
              channelId: messageData.channelId
            }
          );
          break;

        case 'VOICE_USER_JOINED':
          notifyVoiceUserJoined(
            messageData.username,
            { ...data, userId: messageData.userId }
          );
          break;

        case 'VOICE_USER_LEFT':
          notifyVoiceUserLeft(
            messageData.username,
            { ...data, userId: messageData.userId }
          );
          break;

        case 'SERVER_INVITE':
          // Уведомление о приглашении на сервер
          useNotificationStore.getState().addNotification({
            type: 'SERVER_INVITE',
            title: 'Приглашение на сервер',
            message: `${messageData.inviterUsername} пригласил вас на сервер ${messageData.serverName}`,
            data: {
              ...data,
              inviteCode: messageData.inviteCode,
              serverName: messageData.serverName
            },
            priority: 'medium',
            actions: [
              {
                label: 'Принять',
                action: () => console.log('Accept server invite', messageData.inviteCode),
                type: 'primary'
              },
              {
                label: 'Отклонить',
                action: () => console.log('Reject server invite', messageData.inviteCode),
                type: 'secondary'
              }
            ]
          });
          break;

        case 'MESSAGE_REACTION':
          // Уведомление о реакции на сообщение
          useNotificationStore.getState().addNotification({
            type: 'MESSAGE_REACTION',
            title: 'Новая реакция',
            message: `${messageData.reactorUsername} отреагировал на ваше сообщение`,
            data: {
              ...data,
              userId: messageData.reactorId,
              messageId: messageData.messageId
            },
            priority: 'low'
          });
          break;

        default:
          console.log('Unknown notification type:', messageData.type);
      }
    } catch (error) {
      console.error('❌ Error processing WebSocket notification:', error);
    }
  }, [
    lastMessage,
    notifyPrivateMessage,
    notifyFriendRequest,
    notifyFriendRequestAccepted,
    notifyVoiceCall,
    notifyMention,
    notifyVoiceUserJoined,
    notifyVoiceUserLeft
  ]);
};