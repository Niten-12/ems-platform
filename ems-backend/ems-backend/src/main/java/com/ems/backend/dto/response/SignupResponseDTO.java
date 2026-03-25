package com.ems.backend.dto.response;

public class SignupResponseDTO {

    private final String message;
    private final String email;

    public SignupResponseDTO(String message, String email) {
        this.message = message;
        this.email = email;
    }

    public String getMessage() {
        return message;
    }

    public String getEmail() {
        return email;
    }
}