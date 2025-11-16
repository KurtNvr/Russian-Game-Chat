package ru.discordapp.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import ru.discordapp.model.FriendRequest;
import ru.discordapp.model.User;
import ru.discordapp.model.enums.FriendRequestStatus;

import java.util.List;
import java.util.Optional;

public interface FriendRequestRepository extends JpaRepository<FriendRequest, Long> {

    List<FriendRequest> findByReceiverAndStatus(User receiver, FriendRequestStatus status);
    List<FriendRequest> findBySenderAndStatus(User sender, FriendRequestStatus status);

    @Query("SELECT fr FROM FriendRequest fr WHERE " +
            "(fr.sender = :user1 AND fr.receiver = :user2) OR " +
            "(fr.sender = :user2 AND fr.receiver = :user1)")
    List<FriendRequest> findExistingRequestsBetweenUsers(@Param("user1") User user1,
                                                         @Param("user2") User user2);

    Optional<FriendRequest> findBySenderAndReceiverAndStatus(User sender, User receiver,
                                                             FriendRequestStatus status);

    @Query("SELECT fr FROM FriendRequest fr WHERE " +
            "fr.receiver = :user AND fr.status = 'PENDING'")
    List<FriendRequest> findPendingRequestsForUser(@Param("user") User user);
}