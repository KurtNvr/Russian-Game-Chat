package ru.discordapp.dto;

import lombok.Data;
import java.util.Map;

@Data
public class WebRTCMessage {
    private String type; // call-offer, call-answer, ice-candidate, call-accept, call-reject, call-end, user-joined, user-left
    private String from;
    private String to;
    private String channelId;
    private String callId; // Добавлено для приватных звонков
    private Map<String, Object> payload;
    private Long timestamp;

    // Конструкторы для приватных звонков
    public static WebRTCMessage createCallOffer(String from, String to, String callId, Object offer) {
        WebRTCMessage message = new WebRTCMessage();
        message.setType("call-offer");
        message.setFrom(from);
        message.setTo(to);
        message.setCallId(callId);
        message.setPayload(Map.of("sdp", offer));
        message.setTimestamp(System.currentTimeMillis());
        return message;
    }

    public static WebRTCMessage createCallAnswer(String from, String to, String callId, Object answer) {
        WebRTCMessage message = new WebRTCMessage();
        message.setType("call-answer");
        message.setFrom(from);
        message.setTo(to);
        message.setCallId(callId);
        message.setPayload(Map.of("sdp", answer));
        message.setTimestamp(System.currentTimeMillis());
        return message;
    }

    public static WebRTCMessage createCallAccept(String from, String to, String callId) {
        WebRTCMessage message = new WebRTCMessage();
        message.setType("call-accept");
        message.setFrom(from);
        message.setTo(to);
        message.setCallId(callId);
        message.setTimestamp(System.currentTimeMillis());
        return message;
    }

    public static WebRTCMessage createCallReject(String from, String to, String callId, String reason) {
        WebRTCMessage message = new WebRTCMessage();
        message.setType("call-reject");
        message.setFrom(from);
        message.setTo(to);
        message.setCallId(callId);
        message.setPayload(Map.of("reason", reason));
        message.setTimestamp(System.currentTimeMillis());
        return message;
    }

    public static WebRTCMessage createCallEnd(String from, String to, String callId) {
        WebRTCMessage message = new WebRTCMessage();
        message.setType("call-end");
        message.setFrom(from);
        message.setTo(to);
        message.setCallId(callId);
        message.setTimestamp(System.currentTimeMillis());
        return message;
    }

    public static WebRTCMessage createIceCandidate(String from, String to, String callId, Object candidate) {
        WebRTCMessage message = new WebRTCMessage();
        message.setType("ice-candidate");
        message.setFrom(from);
        message.setTo(to);
        message.setCallId(callId);
        message.setPayload(Map.of("candidate", candidate));
        message.setTimestamp(System.currentTimeMillis());
        return message;
    }

    // Существующие конструкторы для голосовых каналов
    public static WebRTCMessage createOffer(String from, String to, String channelId, Object offer) {
        WebRTCMessage message = new WebRTCMessage();
        message.setType("offer");
        message.setFrom(from);
        message.setTo(to);
        message.setChannelId(channelId);
        message.setPayload(Map.of("sdp", offer));
        message.setTimestamp(System.currentTimeMillis());
        return message;
    }

    public static WebRTCMessage createAnswer(String from, String to, String channelId, Object answer) {
        WebRTCMessage message = new WebRTCMessage();
        message.setType("answer");
        message.setFrom(from);
        message.setTo(to);
        message.setChannelId(channelId);
        message.setPayload(Map.of("sdp", answer));
        message.setTimestamp(System.currentTimeMillis());
        return message;
    }

    public static WebRTCMessage createUserJoined(String from, String channelId, String username, Long userId) {
        WebRTCMessage message = new WebRTCMessage();
        message.setType("user-joined");
        message.setFrom(from);
        message.setChannelId(channelId);
        message.setPayload(Map.of(
                "username", username,
                "userId", userId
        ));
        message.setTimestamp(System.currentTimeMillis());
        return message;
    }

    public static WebRTCMessage createUserLeft(String from, String channelId, String username, Long userId) {
        WebRTCMessage message = new WebRTCMessage();
        message.setType("user-left");
        message.setFrom(from);
        message.setChannelId(channelId);
        message.setPayload(Map.of(
                "username", username,
                "userId", userId
        ));
        message.setTimestamp(System.currentTimeMillis());
        return message;
    }

    public static WebRTCMessage createUserStatus(String from, String channelId, Boolean muted, Boolean deafened, Boolean speaking) {
        WebRTCMessage message = new WebRTCMessage();
        message.setType("user-status");
        message.setFrom(from);
        message.setChannelId(channelId);
        message.setPayload(Map.of(
                "muted", muted,
                "deafened", deafened,
                "speaking", speaking
        ));
        message.setTimestamp(System.currentTimeMillis());
        return message;
    }

    public static WebRTCMessage success(String message) {
        WebRTCMessage response = new WebRTCMessage();
        response.setType("success");
        response.setPayload(Map.of("message", message));
        response.setTimestamp(System.currentTimeMillis());
        return response;
    }

    public static WebRTCMessage error(String error) {
        WebRTCMessage response = new WebRTCMessage();
        response.setType("error");
        response.setPayload(Map.of("error", error));
        response.setTimestamp(System.currentTimeMillis());
        return response;
    }
}