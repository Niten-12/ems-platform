package com.ems.backend.dto.response;

public class CurrentUserResponseDTO {

    private final Long id;
    private final String name;
    private final String email;
    private final String role;
    private final String status;
    private final String authProvider;
    private final String createdAt;

    public CurrentUserResponseDTO(
            Long id,
            String name,
            String email,
            String role,
            String status,
            String authProvider,
            String createdAt) {
        this.id = id;
        this.name = name;
        this.email = email;
        this.role = role;
        this.status = status;
        this.authProvider = authProvider;
        this.createdAt = createdAt;
    }

    public Long getId() {
        return id;
    }

    public String getName() {
        return name;
    }

    public String getEmail() {
        return email;
    }

    public String getRole() {
        return role;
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
}
