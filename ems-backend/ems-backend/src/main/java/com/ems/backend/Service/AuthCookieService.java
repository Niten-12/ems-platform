package com.ems.backend.Service;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseCookie;
import org.springframework.stereotype.Service;

import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;

@Service
public class AuthCookieService {

    private final String refreshCookieName;
    private final boolean secureCookie;
    private final long refreshExpirationMs;

    public AuthCookieService(
            @Value("${app.auth.refresh-cookie-name:ems_refresh_token}") String refreshCookieName,
            @Value("${app.auth.refresh-cookie-secure:false}") boolean secureCookie,
            @Value("${app.auth.refresh-expiration-ms:604800000}") long refreshExpirationMs) {
        this.refreshCookieName = refreshCookieName;
        this.secureCookie = secureCookie;
        this.refreshExpirationMs = refreshExpirationMs;
    }

    public String buildRefreshCookieHeader(String refreshToken) {
        return ResponseCookie.from(refreshCookieName, refreshToken)
                .httpOnly(true)
                .secure(secureCookie)
                .sameSite("Lax")
                .path("/")
                .maxAge(refreshExpirationMs / 1000)
                .build()
                .toString();
    }

    public String clearRefreshCookieHeader() {
        return ResponseCookie.from(refreshCookieName, "")
                .httpOnly(true)
                .secure(secureCookie)
                .sameSite("Lax")
                .path("/")
                .maxAge(0)
                .build()
                .toString();
    }

    public String extractRefreshToken(HttpServletRequest request) {
        if (request.getCookies() == null) {
            return null;
        }

        for (Cookie cookie : request.getCookies()) {
            if (refreshCookieName.equals(cookie.getName())) {
                return cookie.getValue();
            }
        }

        return null;
    }
}
