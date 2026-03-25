package com.ems.backend.Service;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.LocalDateTime;
import java.util.Optional;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import com.ems.backend.exception.UnauthorizedException;
import com.ems.backend.model.AuthProviderType;
import com.ems.backend.model.Role;
import com.ems.backend.model.User;
import com.ems.backend.model.UserSession;
import com.ems.backend.model.UserStatus;
import com.ems.backend.repository.UserSessionRepository;

@ExtendWith(MockitoExtension.class)
class AuthSessionServiceTest {

    @Mock
    private UserSessionRepository userSessionRepository;

    @InjectMocks
    private AuthSessionService authSessionService;

    @BeforeEach
    void setUp() {
        authSessionService = new AuthSessionService(userSessionRepository, 604800000L);
    }

    @Test
    void rotateSession_replacesRefreshTokenHash() {
        User user = buildUser(UserStatus.ACTIVE);
        UserSession session = buildSession(user, "old-refresh-hash");

        when(userSessionRepository.findByRefreshTokenHashAndRevokedAtIsNull(any()))
                .thenReturn(Optional.of(session));
        when(userSessionRepository.save(any(UserSession.class))).thenAnswer(invocation -> invocation.getArgument(0));

        AuthSessionService.SessionTokens rotated = authSessionService.rotateSession("old-refresh-token");

        assertNotEquals("old-refresh-token", rotated.refreshToken());
        assertNotEquals("old-refresh-hash", session.getRefreshTokenHash());

        ArgumentCaptor<UserSession> captor = ArgumentCaptor.forClass(UserSession.class);
        verify(userSessionRepository).save(captor.capture());
        assertEquals(session.getRefreshTokenHash(), captor.getValue().getRefreshTokenHash());
    }

    @Test
    void rotateSession_rejectsInactiveUsers() {
        User user = buildUser(UserStatus.INACTIVE);
        UserSession session = buildSession(user, "inactive-refresh-hash");

        when(userSessionRepository.findByRefreshTokenHashAndRevokedAtIsNull(any()))
                .thenReturn(Optional.of(session));

        UnauthorizedException exception = assertThrows(
                UnauthorizedException.class,
                () -> authSessionService.rotateSession("inactive-refresh-token"));

        assertEquals("User account is not active", exception.getMessage());
    }

    private User buildUser(UserStatus status) {
        User user = new User();
        user.setName("Test User");
        user.setEmail("user@test.com");
        user.setPassword("encoded-password");
        user.setRole(Role.EMPLOYEE);
        user.setStatus(status);
        user.setAuthProvider(AuthProviderType.LOCAL);
        user.setCreatedAt(LocalDateTime.now());
        return user;
    }

    private UserSession buildSession(User user, String refreshTokenHash) {
        UserSession session = new UserSession();
        session.setUser(user);
        session.setRefreshTokenHash(refreshTokenHash);
        session.setCreatedAt(LocalDateTime.now().minusMinutes(5));
        session.setLastUsedAt(LocalDateTime.now().minusMinutes(1));
        session.setExpiresAt(LocalDateTime.now().plusDays(1));
        session.setRevokedAt(null);
        return session;
    }
}
