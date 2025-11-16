package ru.discordapp.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.socket.TextMessage;
import org.springframework.web.socket.WebSocketSession;
import ru.discordapp.dto.WebRTCMessage;
import ru.discordapp.model.CallSession;
import ru.discordapp.model.User;
import ru.discordapp.model.enums.CallStatus;
import ru.discordapp.repository.CallSessionRepository;
import ru.discordapp.repository.UserRepository;
import ru.discordapp.util.JwtUtils;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.concurrent.ConcurrentHashMap;

@Slf4j
@Service
@RequiredArgsConstructor
public class CallService {

    private final WebSocketService webSocketService;
    private final UserRepository userRepository;
    private final CallSessionRepository callSessionRepository;
    private final JwtUtils jwtUtils;
    private final FriendService friendService;

    // In-memory хранилище активных звонков для быстрого доступа
    private final ConcurrentHashMap<String, CallSession> activeCalls = new ConcurrentHashMap<>();

    // Активные статусы звонков
    private static final List<CallStatus> ACTIVE_STATUSES = List.of(CallStatus.RINGING, CallStatus.ACTIVE);

    private final Map<String, String> userSessions = new ConcurrentHashMap<>();

    /**
     * Обработка входящих WebRTC сообщений для приватных звонков
     */
    @Transactional
    public void handleCallSignaling(WebRTCMessage message, String token) {
        try {
            Long userId = getUserIdFromToken(token);
            if (userId == null) {
                log.error("Cannot extract user ID from token");
                return;
            }

            String callId = message.getCallId();
            String targetUserId = message.getTo();

            switch (message.getType()) {
                case "call-offer":
                    handleCallOffer(message, userId, targetUserId, callId);
                    break;
                case "call-answer":
                    handleCallAnswer(message, userId, callId);
                    break;
                case "call-accept":
                    handleCallAccept(message, userId, callId);
                    break;
                case "call-reject":
                    handleCallReject(message, userId, callId);
                    break;
                case "call-end":
                    handleCallEnd(message, userId, callId);
                    break;
                case "ice-candidate":
                    handleIceCandidate(message, userId, targetUserId, callId);
                    break;
                default:
                    log.warn("Unknown call message type: {}", message.getType());
            }

        } catch (Exception e) {
            log.error("Error handling call signaling: {}", e.getMessage(), e);
            sendCallError(getUserIdFromToken(token), "Internal server error");
        }
    }

    /**
     * Обработка предложения звонка
     */
    private void handleCallOffer(WebRTCMessage offer, Long callerId, String targetUserId, String callId) {
        try {
            Long calleeId = Long.parseLong(targetUserId);

            // Проверяем возможность звонка
            if (!canUsersCallEachOther(callerId, calleeId)) {
                sendCallError(callerId, "Cannot call this user");
                return;
            }

            // Проверяем, не занят ли пользователь другим звонком
            if (isUserInActiveCall(calleeId)) {
                sendCallError(callerId, "User is currently in another call");
                return;
            }

            // Проверяем доступность пользователя
            if (!friendService.isUserAvailableForCall(calleeId)) {
                sendCallError(callerId, "User is not available for calls");
                return;
            }

            // Создаем сессию звонка
            CallSession callSession = createCallSession(callerId, calleeId, callId, offer);

            // Сохраняем в памяти для быстрого доступа
            activeCalls.put(callId, callSession);

            // Отправляем уведомление о входящем звонке
            WebRTCMessage callNotification = WebRTCMessage.createCallOffer(
                    callerId.toString(),
                    calleeId.toString(),
                    callId,
                    offer.getPayload().get("sdp")
            );

            // Используем новый метод отправки
            webSocketService.sendWebRTCMessage(calleeId, callNotification);

            // Также отправляем уведомление
            webSocketService.sendCallNotification(calleeId, callerId, callId);

            log.info("Call offer sent from {} to {}", callerId, calleeId);

        } catch (NumberFormatException e) {
            log.error("Invalid target user ID: {}", targetUserId);
            sendCallError(callerId, "Invalid user ID");
        } catch (Exception e) {
            log.error("Error handling call offer: {}", e.getMessage(), e);
            sendCallError(callerId, "Failed to initiate call");
        }
    }

    /**
     * Обработка принятия звонка
     */
    private void handleCallAccept(WebRTCMessage message, Long calleeId, String callId) {
        try {
            CallSession callSession = activeCalls.get(callId);
            if (callSession == null || !callSession.getCallee().getId().equals(calleeId)) {
                sendCallError(calleeId, "Call session not found");
                return;
            }

            // Обновляем статус звонка
            callSession.setStatus(CallStatus.ACTIVE);
            callSessionRepository.save(callSession);

            // Уведомляем звонящего о принятии звонка
            WebRTCMessage acceptMessage = WebRTCMessage.createCallAccept(
                    calleeId.toString(),
                    callSession.getCaller().getId().toString(),
                    callId
            );

            webSocketService.sendWebRTCMessage(callSession.getCaller().getId(), acceptMessage);
            log.info("Call accepted by {} from {}", calleeId, callSession.getCaller().getId());

        } catch (Exception e) {
            log.error("Error handling call accept: {}", e.getMessage(), e);
            sendCallError(calleeId, "Failed to accept call");
        }
    }

    /**
     * Обработка ответа на звонок (SDP answer)
     */
    private void handleCallAnswer(WebRTCMessage answer, Long calleeId, String callId) {
        try {
            CallSession callSession = activeCalls.get(callId);
            if (callSession == null || !callSession.getCallee().getId().equals(calleeId)) {
                return;
            }

            // Сохраняем SDP answer
            Object sdpAnswer = answer.getPayload().get("sdp");
            if (sdpAnswer != null) {
                callSession.setCalleeSdpAnswer(sdpAnswer.toString());
                callSessionRepository.save(callSession);
            }

            // Пересылаем answer звонящему
            WebRTCMessage answerMessage = WebRTCMessage.createCallAnswer(
                    calleeId.toString(),
                    callSession.getCaller().getId().toString(),
                    callId,
                    sdpAnswer
            );

            webSocketService.sendWebRTCMessage(callSession.getCaller().getId(), answerMessage);

        } catch (Exception e) {
            log.error("Error handling call answer: {}", e.getMessage(), e);
        }
    }

    /**
     * Обработка отклонения звонка
     */
    private void handleCallReject(WebRTCMessage reject, Long calleeId, String callId) {
        try {
            CallSession callSession = activeCalls.get(callId);
            if (callSession != null && callSession.getCallee().getId().equals(calleeId)) {
                // Обновляем статус
                callSession.rejectCall();
                callSessionRepository.save(callSession);

                // Уведомляем звонящего
                String reason = (String) reject.getPayload().get("reason");
                WebRTCMessage rejection = WebRTCMessage.createCallReject(
                        calleeId.toString(),
                        callSession.getCaller().getId().toString(),
                        callId,
                        reason != null ? reason : "Call rejected"
                );

                webSocketService.sendWebRTCMessage(callSession.getCaller().getId(), rejection);
                activeCalls.remove(callId);

                log.info("Call rejected by {} from {}", calleeId, callSession.getCaller().getId());
            }
        } catch (Exception e) {
            log.error("Error handling call rejection: {}", e.getMessage(), e);
        }
    }

    /**
     * Обработка завершения звонка
     */
    private void handleCallEnd(WebRTCMessage end, Long userId, String callId) {
        try {
            CallSession callSession = activeCalls.get(callId);
            if (callSession != null &&
                    (callSession.getCaller().getId().equals(userId) ||
                            callSession.getCallee().getId().equals(userId))) {

                // Завершаем звонок
                callSession.endCall();
                callSessionRepository.save(callSession);

                // Уведомляем другого участника
                Long otherUserId = callSession.getOtherUserId(userId);
                if (otherUserId != null) {
                    WebRTCMessage endMessage = WebRTCMessage.createCallEnd(
                            userId.toString(),
                            otherUserId.toString(),
                            callId
                    );
                    webSocketService.sendWebRTCMessage(otherUserId, endMessage);
                }

                activeCalls.remove(callId);
                log.info("Call ended: {}", callId);
            }
        } catch (Exception e) {
            log.error("Error handling call end: {}", e.getMessage(), e);
        }
    }

    /**
     * Обработка ICE кандидатов
     */
    private void handleIceCandidate(WebRTCMessage message, Long fromUserId, String targetUserId, String callId) {
        try {
            Long toUserId = Long.parseLong(targetUserId);
            CallSession callSession = activeCalls.get(callId);

            if (callSession != null &&
                    (callSession.getCaller().getId().equals(fromUserId) ||
                            callSession.getCallee().getId().equals(fromUserId)) &&
                    (callSession.getCaller().getId().equals(toUserId) ||
                            callSession.getCallee().getId().equals(toUserId))) {

                // Пересылаем ICE кандидат
                WebRTCMessage iceMessage = WebRTCMessage.createIceCandidate(
                        fromUserId.toString(),
                        toUserId.toString(),
                        callId,
                        message.getPayload().get("candidate")
                );

                webSocketService.sendWebRTCMessage(toUserId, iceMessage);
            }
        } catch (NumberFormatException e) {
            log.error("Invalid target user ID for ICE candidate: {}", targetUserId);
        } catch (Exception e) {
            log.error("Error handling ICE candidate: {}", e.getMessage(), e);
        }
    }

    /**
     * Создание сессии звонка
     */
    private CallSession createCallSession(Long callerId, Long calleeId, String callId, WebRTCMessage offer) {
        User caller = userRepository.findById(callerId)
                .orElseThrow(() -> new RuntimeException("Caller not found"));
        User callee = userRepository.findById(calleeId)
                .orElseThrow(() -> new RuntimeException("Callee not found"));

        CallSession callSession = new CallSession();
        callSession.setCallId(callId);
        callSession.setCaller(caller);
        callSession.setCallee(callee);
        callSession.setStatus(CallStatus.RINGING);

        // Сохраняем SDP offer
        Object sdpOffer = offer.getPayload().get("sdp");
        if (sdpOffer != null) {
            callSession.setCallerSdpOffer(sdpOffer.toString());
        }

        return callSessionRepository.save(callSession);
    }

    /**
     * Проверка возможности звонка между пользователями
     */
    private boolean canUsersCallEachOther(Long user1Id, Long user2Id) {
        if (user1Id.equals(user2Id)) {
            return false; // Нельзя звонить самому себе
        }

        // Проверяем, что оба пользователя существуют
        Optional<User> user1 = userRepository.findById(user1Id);
        Optional<User> user2 = userRepository.findById(user2Id);

        if (user1.isEmpty() || user2.isEmpty()) {
            return false;
        }

        // Проверяем, что пользователи друзья
        return friendService.areFriends(user1Id, user2Id);
    }

    /**
     * Проверка, участвует ли пользователь в активном звонке
     */
    private boolean isUserInActiveCall(Long userId) {
        // Используем in-memory хранилище для быстрой проверки
        boolean inMemoryCheck = activeCalls.values().stream()
                .anyMatch(call -> call.isActive() &&
                        (call.getCaller().getId().equals(userId) ||
                                call.getCallee().getId().equals(userId)));

        if (inMemoryCheck) {
            return true;
        }

        // Дополнительная проверка в базе данных
        try {
            List<CallSession> activeCallsFromDb = callSessionRepository.findActiveCallsByUserId(userId);
            return !activeCallsFromDb.isEmpty();
        } catch (Exception e) {
            log.warn("Error checking active calls in database: {}", e.getMessage());
            return false;
        }
    }

    /**
     * Получение истории звонков пользователя
     */
    @Transactional(readOnly = true)
    public List<CallSession> getCallHistory(Long userId) {
        return callSessionRepository.findByCallerIdOrCalleeIdOrderByStartedAtDesc(userId, userId);
    }

    /**
     * Получение активных звонков пользователя
     */
    @Transactional(readOnly = true)
    public List<CallSession> getActiveCalls(Long userId) {
        try {
            // Используем метод с фиксированными статусами
            return callSessionRepository.findActiveCallsByUserId(userId);
        } catch (Exception e) {
            log.warn("Error using fixed status method, falling back to parameterized method: {}", e.getMessage());
            // Fallback: используем метод с параметрами
            return callSessionRepository.findByUserIdAndStatusIn(userId, ACTIVE_STATUSES);
        }
    }

    /**
     * Принудительное завершение всех активных звонков пользователя
     */
    @Transactional
    public void forceEndAllUserCalls(Long userId) {
        try {
            List<CallSession> activeUserCalls = getActiveCalls(userId);
            for (CallSession call : activeUserCalls) {
                call.endCall();
                callSessionRepository.save(call);

                // Уведомляем другого участника
                Long otherUserId = call.getOtherUserId(userId);
                if (otherUserId != null) {
                    WebRTCMessage endMessage = WebRTCMessage.createCallEnd(
                            userId.toString(),
                            otherUserId.toString(),
                            call.getCallId()
                    );
                    webSocketService.sendWebRTCMessage(otherUserId, endMessage);
                }

                activeCalls.remove(call.getCallId());
            }
            log.info("Force ended all calls for user: {}", userId);
        } catch (Exception e) {
            log.error("Error force ending calls for user {}: {}", userId, e.getMessage());
        }
    }

    private void sendCallError(Long userId, String error) {
        if (userId != null) {
            WebRTCMessage errorMessage = WebRTCMessage.error(error);
            webSocketService.sendWebRTCMessage(userId, errorMessage);
        }
    }

    private Long getUserIdFromToken(String token) {
        try {
            if (token != null && jwtUtils.validateJwtToken(token)) {
                String username = jwtUtils.getUserNameFromJwtToken(token);
                Optional<User> user = userRepository.findByUsername(username);
                return user.map(User::getId).orElse(null);
            }
        } catch (Exception e) {
            log.error("Error extracting user ID from token: {}", e.getMessage());
        }
        return null;
    }

    /**
     * Интеграция с WebSocket для отправки сообщений через VoiceWebSocketHandler
     */
    public void sendCallMessage(Long userId, Object message) {
        try {
            // Вместо прямого доступа к сессиям, используем существующий WebSocketService
            // или создаем интеграцию через VoiceWebSocketHandler
            log.info("📞 Call message for user {}: {}", userId, message);

            // Временная реализация - логируем сообщение
            // В полной реализации нужно интегрировать с VoiceWebSocketHandler
            if (webSocketService != null) {
                // Используем существующий сервис для отправки WebRTC сообщений
                WebRTCMessage webRTCMessage = convertToWebRTCMessage(message);
                if (webRTCMessage != null) {
                    webSocketService.sendWebRTCMessage(userId, webRTCMessage);
                }
            }
        } catch (Exception e) {
            log.error("Error sending call message to user {}: {}", userId, e.getMessage());
        }
    }

    private WebRTCMessage convertToWebRTCMessage(Object message) {
        try {
            // Простая конвертация - в реальной реализации нужно парсить сообщение
            if (message instanceof Map) {
                @SuppressWarnings("unchecked")
                Map<String, Object> messageMap = (Map<String, Object>) message;
                WebRTCMessage webRTCMessage = new WebRTCMessage();
                // Заполняем поля на основе messageMap
                return webRTCMessage;
            }
            return null;
        } catch (Exception e) {
            log.error("Error converting message to WebRTCMessage: {}", e.getMessage());
            return null;
        }
    }
}