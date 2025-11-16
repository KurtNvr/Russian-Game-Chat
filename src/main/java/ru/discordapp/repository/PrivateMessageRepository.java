package ru.discordapp.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import ru.discordapp.model.PrivateMessage;
import ru.discordapp.model.User;
import ru.discordapp.model.enums.MessageType;

import java.util.List;
import java.util.Optional;

@Repository
public interface PrivateMessageRepository extends JpaRepository<PrivateMessage, Long> {

    // Найти все сообщения между двумя пользователями
    @Query("SELECT pm FROM PrivateMessage pm WHERE " +
            "((pm.sender.id = :user1Id AND pm.receiver.id = :user2Id) OR " +
            "(pm.sender.id = :user2Id AND pm.receiver.id = :user1Id)) " +
            "AND pm.isDeleted = false " +
            "ORDER BY pm.timestamp ASC")
    List<PrivateMessage> findConversation(@Param("user1Id") Long user1Id,
                                          @Param("user2Id") Long user2Id);

    // Найти непрочитанные сообщения для пользователя
    @Query("SELECT pm FROM PrivateMessage pm WHERE " +
            "pm.receiver.id = :userId AND pm.isRead = false AND pm.isDeleted = false " +
            "ORDER BY pm.timestamp DESC")
    List<PrivateMessage> findUnreadMessages(@Param("userId") Long userId);

    // Найти последние сообщения для пользователя (для списка чатов)
    @Query("SELECT pm FROM PrivateMessage pm WHERE " +
            "(pm.sender.id = :userId OR pm.receiver.id = :userId) " +
            "AND pm.isDeleted = false " +
            "AND pm.id IN (" +
            "   SELECT MAX(pm2.id) FROM PrivateMessage pm2 " +
            "   WHERE (pm2.sender.id = :userId OR pm2.receiver.id = :userId) " +
            "   GROUP BY " +
            "       CASE " +
            "           WHEN pm2.sender.id = :userId THEN pm2.receiver.id " +
            "           ELSE pm2.sender.id " +
            "       END" +
            ") " +
            "ORDER BY pm.timestamp DESC")
    List<PrivateMessage> findRecentConversations(@Param("userId") Long userId);

    // Посчитать непрочитанные сообщения
    @Query("SELECT COUNT(pm) FROM PrivateMessage pm WHERE " +
            "pm.receiver.id = :userId AND pm.isRead = false AND pm.isDeleted = false")
    Long countUnreadMessages(@Param("userId") Long userId);

    // Найти сообщения с вложениями
    @Query("SELECT pm FROM PrivateMessage pm WHERE " +
            "(pm.sender.id = :userId OR pm.receiver.id = :userId) " +
            "AND pm.attachmentUrl IS NOT NULL " +
            "AND pm.isDeleted = false " +
            "ORDER BY pm.timestamp DESC")
    List<PrivateMessage> findMessagesWithAttachments(@Param("userId") Long userId);

    // Пометить сообщения как прочитанные
    @Query("UPDATE PrivateMessage pm SET pm.isRead = true, pm.readAt = CURRENT_TIMESTAMP " +
            "WHERE pm.receiver.id = :userId AND pm.sender.id = :senderId AND pm.isRead = false")
    void markConversationAsRead(@Param("userId") Long userId, @Param("senderId") Long senderId);

    // Найти сообщения по типу
    List<PrivateMessage> findByMessageTypeAndIsDeletedFalse(MessageType messageType);
}
