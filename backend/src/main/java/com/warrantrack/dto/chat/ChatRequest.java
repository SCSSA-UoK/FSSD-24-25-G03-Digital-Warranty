package com.warrantrack.dto.chat;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import java.util.List;

public class ChatRequest {
    @NotEmpty(message = "Conversation messages cannot be empty")
    @Valid
    private List<ChatMessageDto> messages;

    public ChatRequest() {
    }

    public List<ChatMessageDto> getMessages() {
        return messages;
    }

    public void setMessages(List<ChatMessageDto> messages) {
        this.messages = messages;
    }
}
