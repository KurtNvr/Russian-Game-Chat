package ru.discordapp.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.messaging.simp.config.MessageBrokerRegistry;
import org.springframework.web.socket.WebSocketHandler;
import org.springframework.web.socket.config.annotation.*;
import org.springframework.web.socket.server.support.HttpSessionHandshakeInterceptor;

@Configuration
@EnableWebSocket
@EnableWebSocketMessageBroker
public class WebSocketConfiguration implements WebSocketConfigurer, WebSocketMessageBrokerConfigurer {

    // ========== STOMP WebSocket Configuration (для чата) ==========

    @Override
    public void configureMessageBroker(MessageBrokerRegistry config) {
        config.enableSimpleBroker("/topic", "/queue");
        config.setApplicationDestinationPrefixes("/app");
        config.setUserDestinationPrefix("/user");
    }

    @Override
    public void registerStompEndpoints(StompEndpointRegistry registry) {
        registry.addEndpoint("/ws-stomp")
                .setAllowedOriginPatterns("*")
                .withSockJS();
    }

    // ========== Raw WebSocket Configuration (для голосовой связи) ==========

    @Override
    public void registerWebSocketHandlers(WebSocketHandlerRegistry registry) {
        // General WebSocket for low-level communication
        registry.addHandler(generalWebSocketHandler(), "/ws")
                .setAllowedOriginPatterns("*")
                .addInterceptors(new HttpSessionHandshakeInterceptor());

        // Specialized WebSocket for voice signaling
        registry.addHandler(voiceWebSocketHandler(), "/ws/voice")
                .setAllowedOriginPatterns("*")
                .addInterceptors(new HttpSessionHandshakeInterceptor());

        // WebRTC signaling endpoint
        registry.addHandler(webRTCWebSocketHandler(), "/ws/webrtc")
                .setAllowedOriginPatterns("*")
                .addInterceptors(new HttpSessionHandshakeInterceptor());
    }

    @Bean
    public WebSocketHandler generalWebSocketHandler() {
        return new GeneralWebSocketHandler();
    }

    @Bean
    public WebSocketHandler voiceWebSocketHandler() {
        return new VoiceWebSocketHandler();
    }

    @Bean
    public WebSocketHandler webRTCWebSocketHandler() {
        return new WebRTCWebSocketHandler();
    }
}