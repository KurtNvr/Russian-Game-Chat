// model/ChatMessage.java
package ru.discordapp.model;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import org.hibernate.annotations.CreationTimestamp;

import java.time.LocalDateTime;

@Getter
@Setter
@Entity
@Table(name = "chat_messages")
public class ChatMessage {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String content;

    @CreationTimestamp
    private LocalDateTime timestamp;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    // УДАЛЯЕМ это поле - оно конфликтует с relationship
    // private String channelId;

    // Оставляем только relationship поле
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "channel_id", nullable = false)
    private Channel channel;

    // Удаляем метод запроса из entity - он должен быть в Repository
    // @Query("SELECT cm FROM ChatMessage cm WHERE cm.channel.id = :channelId ORDER BY cm.timestamp ASC")
    // List<ChatMessage> findByChannelIdOrderByTimestampAsc(@Param("channelId") Long channelId) {
    //     return null;
    // }
}