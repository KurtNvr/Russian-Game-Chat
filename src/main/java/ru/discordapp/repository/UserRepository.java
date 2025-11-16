package ru.discordapp.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import ru.discordapp.model.User;
import ru.discordapp.model.enums.UserStatus;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Repository
public interface UserRepository extends JpaRepository<User, Long> {

    // Основные методы поиска
    Optional<User> findByUsername(String username);
    Optional<User> findByEmail(String email);

    // Проверка существования
    Boolean existsByUsername(String username);
    Boolean existsByEmail(String email);

    // Поиск пользователей по имени пользователя или email
    @Query("SELECT u FROM User u WHERE " +
            "LOWER(u.username) LIKE LOWER(CONCAT('%', :query, '%')) OR " +
            "LOWER(u.email) LIKE LOWER(CONCAT('%', :query, '%'))")
    List<User> findByUsernameContainingIgnoreCaseOrEmailContainingIgnoreCase(@Param("query") String query);

    // Альтернативный вариант с отдельными параметрами
    @Query("SELECT u FROM User u WHERE " +
            "LOWER(u.username) LIKE LOWER(CONCAT('%', :username, '%')) OR " +
            "LOWER(u.email) LIKE LOWER(CONCAT('%', :email, '%'))")
    List<User> searchUsers(@Param("username") String username, @Param("email") String email);

    // Поиск онлайн пользователей
    List<User> findByIsOnlineTrue();

    // Поиск по статусу
    List<User> findByStatus(UserStatus status);

    // Поиск пользователей по имени (без учета регистра)
    List<User> findByUsernameContainingIgnoreCase(String username);

    // Поиск пользователей по email (без учета регистра)
    List<User> findByEmailContainingIgnoreCase(String email);

    // Подсчет онлайн пользователей
    long countByIsOnlineTrue();

    // Поиск пользователей, которые были онлайн после указанной даты
    List<User> findByLastSeenAfter(LocalDateTime dateTime);

    // Поиск пользователей по роли (если есть поле roles)
    // @Query("SELECT u FROM User u JOIN u.roles r WHERE r.name = :roleName")
    // List<User> findByRoleName(@Param("roleName") String roleName);
}