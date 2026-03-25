package com.ems.backend.Controller;

import java.time.format.DateTimeFormatter;

import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.ems.backend.Service.AuthCookieService;
import com.ems.backend.Service.AuthSessionService;
import com.ems.backend.Service.UserService;
import com.ems.backend.dto.request.LoginRequestDTO;
import com.ems.backend.dto.response.CurrentUserResponseDTO;
import com.ems.backend.dto.response.LoginResponseDTO;
import com.ems.backend.exception.UnauthorizedException;
import com.ems.backend.model.User;
import com.ems.backend.security.JwtService;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;

@RestController
@RequestMapping("/api/v1/auth")
public class AuthController {

    private static final DateTimeFormatter RESPONSE_TIME_FORMATTER = DateTimeFormatter.ISO_LOCAL_DATE_TIME;

    private final UserService userService;
    private final JwtService jwtService;
    private final AuthSessionService authSessionService;
    private final AuthCookieService authCookieService;

    public AuthController(
            UserService userService,
            JwtService jwtService,
            AuthSessionService authSessionService,
            AuthCookieService authCookieService) {
        this.userService = userService;
        this.jwtService = jwtService;
        this.authSessionService = authSessionService;
        this.authCookieService = authCookieService;
    }

    @PostMapping("/login")
    public ResponseEntity<LoginResponseDTO> login(@Valid @RequestBody LoginRequestDTO request) {
        User user = userService.authenticate(request.getEmail(), request.getPassword());
        AuthSessionService.SessionTokens sessionTokens = authSessionService.createSession(user);

        LoginResponseDTO response = buildLoginResponse(user);

        return ResponseEntity.ok()
                .header(HttpHeaders.SET_COOKIE, authCookieService.buildRefreshCookieHeader(sessionTokens.refreshToken()))
                .body(response);
    }

    @PostMapping("/refresh")
    public ResponseEntity<LoginResponseDTO> refresh(HttpServletRequest request) {
        String refreshToken = authCookieService.extractRefreshToken(request);
        if (refreshToken == null || refreshToken.isBlank()) {
            throw new UnauthorizedException("Session is invalid or expired");
        }

        AuthSessionService.SessionTokens sessionTokens = authSessionService.rotateSession(refreshToken);
        LoginResponseDTO response = buildLoginResponse(sessionTokens.session().getUser());

        return ResponseEntity.ok()
                .header(HttpHeaders.SET_COOKIE, authCookieService.buildRefreshCookieHeader(sessionTokens.refreshToken()))
                .body(response);
    }

    @GetMapping("/me")
    public ResponseEntity<CurrentUserResponseDTO> me(Authentication authentication) {
        if (authentication == null || authentication.getName() == null) {
            throw new UnauthorizedException("Authentication is required");
        }

        User user = userService.findActiveUserByEmail(authentication.getName());

        return ResponseEntity.ok(new CurrentUserResponseDTO(
                user.getId(),
                user.getName(),
                user.getEmail(),
                user.getRole().name(),
                user.getStatus().name(),
                user.getAuthProvider().name(),
                user.getCreatedAt().format(RESPONSE_TIME_FORMATTER)));
    }

    @PostMapping("/logout")
    public ResponseEntity<Void> logout(HttpServletRequest request) {
        authSessionService.revokeSession(authCookieService.extractRefreshToken(request));

        return ResponseEntity.noContent()
                .header(HttpHeaders.SET_COOKIE, authCookieService.clearRefreshCookieHeader())
                .build();
    }

    private LoginResponseDTO buildLoginResponse(User user) {
        String accessToken = jwtService.generateToken(user.getEmail(), user.getRole().name());
        return new LoginResponseDTO(
                accessToken,
                user.getId(),
                user.getName(),
                user.getRole().name(),
                user.getEmail(),
                user.getStatus().name(),
                user.getAuthProvider().name(),
                user.getCreatedAt().format(RESPONSE_TIME_FORMATTER),
                jwtService.getJwtExpiration());
    }
}
