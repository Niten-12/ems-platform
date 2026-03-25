package com.ems.backend.security;

import java.io.IOException;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.web.authentication.AuthenticationFailureHandler;
import org.springframework.stereotype.Component;
import org.springframework.web.util.UriComponentsBuilder;

import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

@Component
public class GoogleOauth2FailureHandler implements AuthenticationFailureHandler {

    private final String frontendRedirectUrl;

    public GoogleOauth2FailureHandler(
            @Value("${app.auth.google.frontend-redirect-url:http://localhost:3000/}") String frontendRedirectUrl) {
        this.frontendRedirectUrl = frontendRedirectUrl;
    }

    @Override
    public void onAuthenticationFailure(
            HttpServletRequest request,
            HttpServletResponse response,
            AuthenticationException exception) throws IOException, ServletException {
        String redirectUrl = UriComponentsBuilder.fromUriString(frontendRedirectUrl)
                .queryParam("sso", "error")
                .queryParam("provider", "google")
                .queryParam("message", "Google sign-in failed")
                .build(true)
                .toUriString();

        response.sendRedirect(redirectUrl);
    }
}
