package com.ems.backend.dto.response;

public class ActionMessageResponse {

    private final String message;

    public ActionMessageResponse(String message) {
        this.message = message;
    }

    public String getMessage() {
        return message;
    }
}
