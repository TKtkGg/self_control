package com.tktkgg.selfcontrol.service.user;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

import java.lang.reflect.Proxy;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.atomic.AtomicReference;

import org.junit.jupiter.api.Test;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;

import com.tktkgg.selfcontrol.dto.response.UsersResponse;
import com.tktkgg.selfcontrol.entity.User;
import com.tktkgg.selfcontrol.exception.ApiException;
import com.tktkgg.selfcontrol.repository.LikeRepository;
import com.tktkgg.selfcontrol.repository.UserRepository;
import com.tktkgg.selfcontrol.service.auth.AuthService;

class UserServiceTest {
    @Test
    void getUsersUsesVisibleUserQueryAndReturnsPageMetadata() {
        UUID currentUserId = UUID.randomUUID();
        UUID listedUserId = UUID.randomUUID();
        AtomicReference<Object[]> queryArguments = new AtomicReference<>();
        User listedUser = new User();
        listedUser.setId(listedUserId);
        listedUser.setUsername("Ana%_!");

        Page<User> resultPage = new PageImpl<>(
            List.of(listedUser),
            PageRequest.of(2, 10),
            31
        );
        UserRepository userRepository = userRepositoryReturning(resultPage, queryArguments);
        UserService userService = new UserService(
            userRepository,
            (LikeRepository) null,
            new StubAuthService(currentUserId)
        );

        UsersResponse response = userService.getUsers(2, 10, " Ana%_! ");

        assertEquals(List.of(listedUserId), response.users().stream().map(user -> user.id()).toList());
        assertEquals(List.of("Ana%_!"), response.users().stream().map(user -> user.name()).toList());
        assertEquals(2, response.page());
        assertEquals(10, response.size());
        assertEquals(true, response.hasNext());
        assertEquals(4, response.totalPages());

        Object[] arguments = queryArguments.get();
        assertEquals(currentUserId, arguments[0]);
        assertEquals("Ana!%!_!!", arguments[1]);
        Pageable pageable = (Pageable) arguments[2];
        assertEquals(2, pageable.getPageNumber());
        assertEquals(10, pageable.getPageSize());
        assertEquals(
            List.of(Sort.Order.asc("createdAt"), Sort.Order.asc("id")),
            pageable.getSort().toList()
        );
    }

    @Test
    void getUsersTrimsEmptySearchForAllUsers() {
        UUID currentUserId = UUID.randomUUID();
        AtomicReference<Object[]> queryArguments = new AtomicReference<>();
        Page<User> emptyPage = new PageImpl<>(List.of(), PageRequest.of(0, 10), 0);
        UserService userService = new UserService(
            userRepositoryReturning(emptyPage, queryArguments),
            (LikeRepository) null,
            new StubAuthService(currentUserId)
        );

        UsersResponse response = userService.getUsers(0, 10, "   ");

        assertEquals(0, response.totalPages());
        assertEquals(false, response.hasNext());
        assertEquals("", queryArguments.get()[1]);
    }

    @Test
    void getUsersRejectsInvalidPagination() {
        UserService userService = new UserService(null, null, null);
        assertThrows(ApiException.class, () -> userService.getUsers(-1, 10, ""));
        assertThrows(ApiException.class, () -> userService.getUsers(0, 0, ""));
    }

    @SuppressWarnings("unchecked")
    private static UserRepository userRepositoryReturning(
        Page<User> page,
        AtomicReference<Object[]> queryArguments
    ) {
        return (UserRepository) Proxy.newProxyInstance(
            UserRepository.class.getClassLoader(),
            new Class<?>[] { UserRepository.class },
            (proxy, method, arguments) -> {
                if (method.getName().equals("findVisibleUsersExceptCurrent")) {
                    queryArguments.set(arguments);
                    return page;
                }
                throw new UnsupportedOperationException(method.getName());
            }
        );
    }

    private static final class StubAuthService extends AuthService {
        private final UUID currentUserId;

        private StubAuthService(UUID currentUserId) {
            super(null, null, null, null, null, null, null, null);
            this.currentUserId = currentUserId;
        }

        @Override
        public UUID getCurrentUserId() {
            return currentUserId;
        }
    }
}
