package com.tktkgg.selfcontrol.service.user;

import java.util.UUID;
import java.util.List;
import java.time.LocalDateTime;
import java.util.Optional;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;

import com.tktkgg.selfcontrol.repository.UserRepository;
import com.tktkgg.selfcontrol.service.auth.AuthService;
import com.tktkgg.selfcontrol.entity.User;
import com.tktkgg.selfcontrol.entity.Like;
import com.tktkgg.selfcontrol.repository.LikeRepository;
import com.tktkgg.selfcontrol.dto.response.UserResponse;
import com.tktkgg.selfcontrol.dto.response.UsersResponse;
import com.tktkgg.selfcontrol.dto.response.LikeCountResponse;
import com.tktkgg.selfcontrol.exception.ApiException;

@Service
public class UserService {
    private final LikeRepository likeRepository;
    private final UserRepository userRepository;
    private final AuthService authService;

    public UserService(UserRepository userRepository, LikeRepository likeRepository, AuthService authService) {
        this.likeRepository = likeRepository;
        this.userRepository = userRepository;
        this.authService = authService;
    }

    public UsersResponse getUsers(int page, int size, String username) {
        if (page < 0 || size < 1 || size > 100) {
            throw ApiException.badRequest(
                "INVALID_PAGINATION",
                "page must be 0 or greater and size must be between 1 and 100."
            );
        }

        String normalizedUsername = username == null ? "" : username.trim();
        String escapedUsername = normalizedUsername
            .replace("!", "!!")
            .replace("%", "!%")
            .replace("_", "!_");

        Pageable pageable = PageRequest.of(
            page,
            size,
            Sort.by(Sort.Order.asc("createdAt"), Sort.Order.asc("id"))
        );
        Page<User> users = userRepository.findVisibleUsersExceptCurrent(
            authService.getCurrentUserId(),
            escapedUsername,
            pageable
        );

        List<UserResponse> userResponses = users.getContent().stream()
            .map(user -> new UserResponse(user.getId(), user.getUsername()))
            .toList();

        return new UsersResponse(
            userResponses,
            users.getNumber(),
            users.getSize(),
            users.hasNext(),
            users.getTotalPages()
        );
    }

    public LikeCountResponse likeUser(UUID targetUserId) {
        UUID currentUserId = authService.getCurrentUserId();

        Optional<Like> existingLike = likeRepository.findByUserIdAndTargetUserId(currentUserId, targetUserId);
        if (existingLike.isPresent()) {
            throw ApiException.badRequest("ALREADY_LIKED", "The user is already liked.");
        }

        if (currentUserId.equals(targetUserId)) {
            throw ApiException.forbidden("SELF_LIKE_NOT_ALLOWED", "You cannot like yourself.");
        }

        User currentUser = userRepository.findById(currentUserId).orElseThrow(() ->
            ApiException.notFound("USER_NOT_FOUND", "User not found.")
        );
        User targetUser = userRepository.findById(targetUserId).orElseThrow(() ->
            ApiException.notFound("USER_NOT_FOUND", "User not found.")
        );

        Like like = new Like();
        like.setUser(currentUser);
        like.setTargetUser(targetUser);
        like.setCreatedAt(LocalDateTime.now());
        likeRepository.save(like);

        return new LikeCountResponse(likeRepository.countByTargetUserId(targetUserId), true);
    }

    public LikeCountResponse unlikeUser(UUID targetUserId) {
        UUID currentUserId = authService.getCurrentUserId();
        
        Optional<Like> existingLike = likeRepository.findByUserIdAndTargetUserId(currentUserId, targetUserId);
        if (!existingLike.isPresent()) {
            throw ApiException.badRequest("LIKE_NOT_FOUND", "The user has not been liked.");
        }

        likeRepository.delete(existingLike.get());

        return new LikeCountResponse(likeRepository.countByTargetUserId(targetUserId), false);
    }
}
