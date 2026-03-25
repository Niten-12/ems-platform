package com.ems.backend.dto.response;

public class UserResponseDTO {

    private Long id;
    private String name;
    private String email;
    private String role;
    private String status;
    private String authProvider;
    private String createdAt;

    public UserResponseDTO() {
    }

    public UserResponseDTO(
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
