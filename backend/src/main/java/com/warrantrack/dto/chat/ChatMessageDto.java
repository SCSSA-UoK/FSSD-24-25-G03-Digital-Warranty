package com.warrantrack.dto.chat;

import jakarta.validation.constraints.NotBlank;

public class ChatMessageDto {
    @NotBlank(message = "Message role is required")
    private String role; // "user" or "assistant"

    @NotBlank(message = "Message content is required")
    private String content;

    public ChatMessageDto() {
    }

    public ChatMessageDto(String role, String content) {
        this.role = role;
        this.content = content;
    }

    public String getRole() {
        return role;
    }

    public void setRole(String role) {
        this.role = role;
    }

    public String getContent() {
        return content;
    }

    public void setContent(String content) {
        this.content = content;
    }
}
