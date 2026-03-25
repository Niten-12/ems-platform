package com.ems.backend.Service;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.LocalDateTime;
import java.util.Base64;
import java.util.UUID;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import com.ems.backend.exception.UnauthorizedException;
import com.ems.backend.model.User;
import com.ems.backend.model.UserSession;
import com.ems.backend.model.UserStatus;
import com.ems.backend.repository.UserSessionRepository;

@Service
public class AuthSessionService {

    private final UserSessionRepository userSessionRepository;
    private final long refreshExpirationMs;

    public AuthSessionService(
            UserSessionRepository userSessionRepository,
            @Value("${app.auth.refresh-expiration-ms:604800000}") long refreshExpirationMs) {
        this.userSessionRepository = userSessionRepository;
        this.refreshExpirationMs = refreshExpirationMs;
    }

    public SessionTokens createSession(User user) {
        String rawRefreshToken = generateRefreshToken();
        LocalDateTime now = LocalDateTime.now();

        UserSession session = new UserSession();
        session.setUser(user);
        session.setRefreshTokenHash(hashToken(rawRefreshToken));
        session.setCreatedAt(now);
        session.setLastUsedAt(now);
        session.setExpiresAt(now.plusNanos(refreshExpirationMs * 1_000_000));
        session.setRevokedAt(null);

        userSessionRepository.save(session);
        return new SessionTokens(rawRefreshToken, session);
    }

    public SessionTokens rotateSession(String rawRefreshToken) {
        UserSession session = findValidSession(rawRefreshToken);
        String rotatedRefreshToken = generateRefreshToken();
        LocalDateTime now = LocalDateTime.now();

        session.setRefreshTokenHash(hashToken(rotatedRefreshToken));
        session.setLastUsedAt(now);
        session.setExpiresAt(now.plusNanos(refreshExpirationMs * 1_000_000));
        userSessionRepository.save(session);

        return new SessionTokens(rotatedRefreshToken, session);
    }

    public void revokeSession(String rawRefreshToken) {
        if (rawRefreshToken == null || rawRefreshToken.isBlank()) {
            return;
        }

        userSessionRepository.findByRefreshTokenHashAndRevokedAtIsNull(hashToken(rawRefreshToken))
                .ifPresent(session -> {
                    session.setRevokedAt(LocalDateTime.now());
                    userSessionRepository.save(session);
                });
    }

    public long getRefreshExpirationMs() {
        return refreshExpirationMs;
    }

    private UserSession findValidSession(String rawRefreshToken) {
        UserSession session = userSessionRepository
                .findByRefreshTokenHashAndRevokedAtIsNull(hashToken(rawRefreshToken))
                .orElseThrow(() -> new UnauthorizedException("Session is invalid or expired"));

        if (session.getExpiresAt().isBefore(LocalDateTime.now())) {
            session.setRevokedAt(LocalDateTime.now());
            userSessionRepository.save(session);
            throw new UnauthorizedException("Session is invalid or expired");
        }

        if (session.getUser().getStatus() != UserStatus.ACTIVE) {
            throw new UnauthorizedException("User account is not active");
        }

        return session;
    }

    private String generateRefreshToken() {
        return UUID.randomUUID() + "." + Base64.getUrlEncoder().withoutPadding()
                .encodeToString(UUID.randomUUID().toString().getBytes(StandardCharsets.UTF_8));
    }

    private String hashToken(String token) {
        try {
            MessageDigest digest = MessageDigest.getInstance("SHA-256");
            byte[] hash = digest.digest(token.getBytes(StandardCharsets.UTF_8));
            return Base64.getUrlEncoder().withoutPadding().encodeToString(hash);
        } catch (NoSuchAlgorithmException ex) {
            throw new IllegalStateException("SHA-256 algorithm is not available", ex);
        }
    }

    public record SessionTokens(String refreshToken, UserSession session) {
    }
}
