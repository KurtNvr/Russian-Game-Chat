package ru.discordapp.model;

import jakarta.persistence.*;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;
import ru.discordapp.model.enums.ERole;
import ru.discordapp.model.enums.UserStatus;

import java.time.LocalDateTime;
import java.util.HashSet;
import java.util.Set;

@Getter
@Setter
@Entity
@Table(name = "users",
        uniqueConstraints = {
                @UniqueConstraint(columnNames = "username"),
                @UniqueConstraint(columnNames = "email")
        })
public class User {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @NotBlank
    @Size(max = 20)
    @Column(nullable = false, unique = true, length = 20)
    private String username;

    @NotBlank
    @Size(max = 50)
    @Email
    @Column(nullable = false, unique = true, length = 50)
    private String email;

    @NotBlank
    @Size(max = 120)
    @Column(nullable = false, length = 120)
    private String password;

    @Size(max = 50)
    @Column(name = "first_name", length = 50)
    private String firstName;

    @Size(max = 50)
    @Column(name = "last_name", length = 50)
    private String lastName;

    @Column(name = "avatar_url")
    private String avatarUrl;

    @Column(name = "status")
    @Enumerated(EnumType.STRING)
    private UserStatus status = UserStatus.ONLINE;

    @Column(name = "last_seen")
    private LocalDateTime lastSeen;

    // ДОБАВЛЕНО: Геттер для isOnline с правильным именем
    @Column(name = "is_online")
    private Boolean isOnline = false;

    @Column(name = "created_at")
    private LocalDateTime createdAt;

    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    @ManyToMany(fetch = FetchType.LAZY)
    @JoinTable(name = "user_roles",
            joinColumns = @JoinColumn(name = "user_id"),
            inverseJoinColumns = @JoinColumn(name = "role_id"))
    private Set<Role> roles = new HashSet<>();

    // Связь с серверами, где пользователь является участником
    @ManyToMany(mappedBy = "members")
    private Set<Server> servers = new HashSet<>();

    // Связь с серверами, которыми пользователь владеет
    @OneToMany(mappedBy = "owner", cascade = CascadeType.ALL, orphanRemoval = true)
    private Set<Server> ownedServers = new HashSet<>();

    // Связь с созданными каналами
    @OneToMany(mappedBy = "createdBy", cascade = CascadeType.ALL, orphanRemoval = true)
    private Set<Channel> createdChannels = new HashSet<>();

    // Связь с сообщениями в чате
    @OneToMany(mappedBy = "user", cascade = CascadeType.ALL, orphanRemoval = true)
    private Set<ChatMessage> chatMessages = new HashSet<>();

    // Связь с отправленными приватными сообщениями
    @OneToMany(mappedBy = "sender", cascade = CascadeType.ALL, orphanRemoval = true)
    private Set<PrivateMessage> sentPrivateMessages = new HashSet<>();

    // Связь с полученными приватными сообщениями
    @OneToMany(mappedBy = "receiver", cascade = CascadeType.ALL, orphanRemoval = true)
    private Set<PrivateMessage> receivedPrivateMessages = new HashSet<>();

    // Связь с созданными инвайтами
    @OneToMany(mappedBy = "createdBy", cascade = CascadeType.ALL, orphanRemoval = true)
    private Set<ServerInvite> createdInvites = new HashSet<>();

    // Дополнительные поля профиля
    @Size(max = 500)
    @Column(name = "bio", length = 500)
    private String bio;

    @Column(name = "birth_date")
    private LocalDateTime birthDate;

    @Column(name = "phone_number")
    private String phoneNumber;

    @Column(name = "country")
    private String country;

    @Column(name = "city")
    private String city;

    @Column(name = "is_email_verified")
    private Boolean isEmailVerified = false;

    @Column(name = "email_verified_at")
    private LocalDateTime emailVerifiedAt;

    @Column(name = "is_active")
    private Boolean isActive = true;

    @PrePersist
    protected void onCreate() {
        createdAt = LocalDateTime.now();
        updatedAt = LocalDateTime.now();
        lastSeen = LocalDateTime.now();
    }

    @PreUpdate
    protected void onUpdate() {
        updatedAt = LocalDateTime.now();
    }

    // Helper methods
    public String getFullName() {
        if (firstName != null && lastName != null) {
            return firstName + " " + lastName;
        } else if (firstName != null) {
            return firstName;
        } else {
            return username;
        }
    }

    public boolean hasRole(ERole roleName) {
        return roles.stream().anyMatch(role -> role.getName().equals(roleName));
    }

    public boolean isAdmin() {
        return hasRole(ERole.ROLE_ADMIN);
    }

    public boolean isModerator() {
        return hasRole(ERole.ROLE_MODERATOR) || isAdmin();
    }

    public void updateLastSeen() {
        this.lastSeen = LocalDateTime.now();
    }

    public void setOnline() {
        this.isOnline = true;
        this.status = UserStatus.ONLINE;
        updateLastSeen();
    }

    public void setOffline() {
        this.isOnline = false;
        this.status = UserStatus.OFFLINE;
        updateLastSeen();
    }

    public void setAway() {
        this.isOnline = false;
        this.status = UserStatus.AWAY;
        updateLastSeen();
    }

    public void setDoNotDisturb() {
        this.status = UserStatus.DO_NOT_DISTURB;
        updateLastSeen();
    }

    // ДОБАВЛЕНО: Геттер для совместимости с существующим кодом
    public boolean isOnline() {
        return Boolean.TRUE.equals(isOnline);
    }

    @Override
    public boolean equals(Object o) {
        if (this == o) return true;
        if (!(o instanceof User)) return false;
        User user = (User) o;
        return id != null && id.equals(user.id);
    }

    @Override
    public int hashCode() {
        return getClass().hashCode();
    }

    @Override
    public String toString() {
        return "User{" +
                "id=" + id +
                ", username='" + username + '\'' +
                ", email='" + email + '\'' +
                ", status=" + status +
                ", isOnline=" + isOnline +
                '}';
    }
}