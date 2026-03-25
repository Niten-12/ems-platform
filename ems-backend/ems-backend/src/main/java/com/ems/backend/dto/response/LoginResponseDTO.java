package com.ems.backend.dto.response;

public class LoginResponseDTO {

    private final String token;
    private final Long id;
    private final String name;
    private final String role;
    private final String email;
    private final String status;
    private final String authProvider;
    private final String createdAt;
    private final long expiresInMs;

    public LoginResponseDTO(
            String token,
            Long id,
            String name,
            String role,
            String email,
            String status,
            String authProvider,
            String createdAt,
            long expiresInMs) {
        this.token = token;
        this.id = id;
        this.name = name;
        this.role = role;
        this.email = email;
        this.status = status;
        this.authProvider = authProvider;
        this.createdAt = createdAt;
        this.expiresInMs = expiresInMs;
    }

    public String getToken() {
        return token;
    }

    public Long getId() {
        return id;
    }

    public String getName() {
        return name;
    }

    public String getRole() {
        return role;
    }

    public String getEmail() {
        return email;
    }

    public String getStatus() {
        return status;
    }

    public String getAuthProvider() {
        return authProvider;
    }

    public String getCreatedAt() {
        return createdAt;
    }

    public long getExpiresInMs() {
        return expiresInMs;
    }
}
