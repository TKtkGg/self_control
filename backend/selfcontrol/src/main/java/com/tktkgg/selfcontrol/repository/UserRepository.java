package com.tktkgg.selfcontrol.repository;

import com.tktkgg.selfcontrol.entity.User;
import java.util.Optional;
import java.util.UUID;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface UserRepository extends JpaRepository<User, UUID> {
    Optional<User> findByEmail(String email);
    boolean existsByEmail(String email);

    @Query(
        value = """
            SELECT u
            FROM User u
            JOIN Setting s ON s.user = u
            WHERE s.isPublic = true
              AND u.id <> :currentUserId
              AND (
                :username = ''
                OR LOWER(u.username) LIKE LOWER(CONCAT('%', :username, '%')) ESCAPE '!'
              )
            """,
        countQuery = """
            SELECT COUNT(u)
            FROM User u
            JOIN Setting s ON s.user = u
            WHERE s.isPublic = true
              AND u.id <> :currentUserId
              AND (
                :username = ''
                OR LOWER(u.username) LIKE LOWER(CONCAT('%', :username, '%')) ESCAPE '!'
              )
            """
    )
    Page<User> findVisibleUsersExceptCurrent(
        @Param("currentUserId") UUID currentUserId,
        @Param("username") String username,
        Pageable pageable
    );
}
