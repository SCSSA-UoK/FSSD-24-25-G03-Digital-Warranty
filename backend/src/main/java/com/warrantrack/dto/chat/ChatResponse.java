package com.warrantrack.dto.chat;

import java.util.List;

public class ChatResponse {
    private String reply;
    private List<String> actionsExecuted;
    private List<UiActionDto> uiActions;
    private String model;

    public ChatResponse() {
    }

    public ChatResponse(String reply, List<String> actionsExecuted, List<UiActionDto> uiActions, String model) {
        this.reply = reply;
        this.actionsExecuted = actionsExecuted;
        this.uiActions = uiActions;
        this.model = model;
    }

    public List<UiActionDto> getUiActions() {
        return uiActions;
    }

    public void setUiActions(List<UiActionDto> uiActions) {
        this.uiActions = uiActions;
    }

    public String getReply() {
        return reply;
    }

    public void setReply(String reply) {
        this.reply = reply;
    }

    public List<String> getActionsExecuted() {
        return actionsExecuted;
    }

    public void setActionsExecuted(List<String> actionsExecuted) {
        this.actionsExecuted = actionsExecuted;
    }

    public String getModel() {
        return model;
    }

    public void setModel(String model) {
        this.model = model;
    }
}
