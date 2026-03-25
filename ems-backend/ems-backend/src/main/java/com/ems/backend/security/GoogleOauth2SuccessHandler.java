package com.ems.backend.security;

import java.io.IOException;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.security.core.Authentication;
import org.springframework.security.web.authentication.AuthenticationSuccessHandler;
import org.springframework.security.oauth2.core.user.OAuth2User;
import org.springframework.stereotype.Component;
import org.springframework.web.util.UriComponentsBuilder;

import com.ems.backend.Service.AuthCookieService;
import com.ems.backend.Service.AuthSessionService;
import com.ems.backend.Service.UserService;
import com.ems.backend.Service.UserService.GoogleSsoLoginResult;
import com.ems.backend.Service.UserService.GoogleSsoOutcome;

import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

@Component
public class GoogleOauth2SuccessHandler implements AuthenticationSuccessHandler {

    private final UserService userService;
    private final AuthSessionService authSessionService;
    private final AuthCookieService authCookieService;
    private final String frontendRedirectUrl;

    public GoogleOauth2SuccessHandler(
            UserService userService,
            AuthSessionService authSessionService,
            AuthCookieService authCookieService,
            @Value("${app.auth.google.frontend-redirect-url:http://localhost:3000/}") String frontendRedirectUrl) {
        this.userService = userService;
        this.authSessionService = authSessionService;
        this.authCookieService = authCookieService;
        this.frontendRedirectUrl = frontendRedirectUrl;
    }

    @Override
    public void onAuthenticationSuccess(
            HttpServletRequest request,
            HttpServletResponse response,
            Authentication authentication) throws IOException, ServletException {

        OAuth2User oauth2User = (OAuth2User) authentication.getPrincipal();
        String email = oauth2User.getAttribute("email");
        String name = oauth2User.getAttribute("name");

        if (email == null || email.isBlank()) {
            response.sendRedirect(buildRedirectUrl("error", null, "Google account email is missing"));
            return;
        }

        GoogleSsoLoginResult result = userService.processGoogleSsoUser(name, email);

        if (result.outcome() == GoogleSsoOutcome.APPROVED) {
            AuthSessionService.SessionTokens sessionTokens = authSessionService.createSession(result.user());
            response.addHeader(
                    HttpHeaders.SET_COOKIE,
                    authCookieService.buildRefreshCookieHeader(sessionTokens.refreshToken()));
            response.sendRedirect(buildRedirectUrl("success", result.user().getEmail(), null));
            return;
        }

        if (result.outcome() == GoogleSsoOutcome.PENDING_APPROVAL) {
            response.sendRedirect(buildRedirectUrl("pending", result.user().getEmail(), null));
            return;
        }

        if (result.outcome() == GoogleSsoOutcome.LOCAL_LOGIN_ONLY) {
            response.sendRedirect(buildRedirectUrl(
                    "local-only",
                    result.user().getEmail(),
                    "This account uses email and password sign-in. Please use the normal login form."));
            return;
        }

        response.sendRedirect(buildRedirectUrl("blocked", result.user().getEmail(), null));
    }

    private String buildRedirectUrl(String state, String email, String message) {
        UriComponentsBuilder builder = UriComponentsBuilder.fromUriString(frontendRedirectUrl)
                .queryParam("sso", state)
                .queryParam("provider", "google");

        if (email != null && !email.isBlank()) {
            builder.queryParam("email", email);
        }

        if (message != null && !message.isBlank()) {
            builder.queryParam("message", message);
        }

        return builder.build().encode().toUriString();
    }
}
