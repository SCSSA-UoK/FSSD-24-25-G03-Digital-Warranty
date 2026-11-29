package com.warrantrack.dto.chat;

public class UiActionDto {
    private String type;   // NAVIGATE, THEME, REFRESH_NOTIFICATIONS, REFRESH_VIEW
    private String target; // Route path, theme mode, or null
    private String label;  // Human-readable action description

    public UiActionDto() {
    }

    public UiActionDto(String type, String target, String label) {
        this.type = type;
        this.target = target;
        this.label = label;
    }

    public String getType() {
        return type;
    }

    public void setType(String type) {
        this.type = type;
    }

    public String getTarget() {
        return target;
    }

    public void setTarget(String target) {
        this.target = target;
    }

    public String getLabel() {
        return label;
    }

    public void setLabel(String label) {
        this.label = label;
    }
}
