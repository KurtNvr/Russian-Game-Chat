// repository/ChatMessageRepository.java
package ru.discordapp.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import ru.discordapp.model.ChatMessage;
import ru.discordapp.model.User;

import java.util.List;

@Repository
public interface ChatMessageRepository extends JpaRepository<ChatMessage, Long> {
    List<ChatMessage> findByUserId(Long userId);
    List<ChatMessage> findAllByOrderByTimestampAsc();

    @Query("SELECT cm FROM ChatMessage cm WHERE cm.channel.id = :channelId ORDER BY cm.timestamp ASC")
    List<ChatMessage> findByChannelIdOrderByTimestampAsc(@Param("channelId") Long channelId);

    // ИСПРАВЛЕННЫЙ МЕТОД - используем правильный синтаксис
    @Query(value = "SELECT * FROM chat_messages ORDER BY timestamp DESC LIMIT :count", nativeQuery = true)
    List<ChatMessage> findTopNByOrderByTimestampDesc(@Param("count") int count);

    List<ChatMessage> findByUserOrderByTimestampDesc(User user);

    List<ChatMessage> findByContentContainingIgnoreCase(String content);

    @Query("SELECT cm FROM ChatMessage cm WHERE cm.channel.id = :channelId AND LOWER(cm.content) LIKE LOWER(CONCAT('%', :content, '%'))")
    List<ChatMessage> findByChannelIdAndContentContainingIgnoreCase(@Param("channelId") Long channelId,
                                                                    @Param("content") String content);
}