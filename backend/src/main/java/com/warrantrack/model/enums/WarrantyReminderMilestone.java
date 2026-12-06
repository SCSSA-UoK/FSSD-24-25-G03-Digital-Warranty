package com.warrantrack.model.enums;

/**
 * Milestones at which customers automatically receive warranty expiry notifications.
 */
public enum WarrantyReminderMilestone {
    DAYS_30(30, NotificationType.WARRANTY_EXPIRING_SOON),
    DAYS_7(7, NotificationType.WARRANTY_EXPIRING_SOON),
    DAYS_1(1, NotificationType.WARRANTY_EXPIRING_SOON),
    EXPIRED(0, NotificationType.WARRANTY_EXPIRED);

    private final int daysBeforeExpiry;
    private final NotificationType notificationType;

    WarrantyReminderMilestone(int daysBeforeExpiry, NotificationType notificationType) {
        this.daysBeforeExpiry = daysBeforeExpiry;
        this.notificationType = notificationType;
    }

    public int getDaysBeforeExpiry() {
        return daysBeforeExpiry;
    }

    public NotificationType getNotificationType() {
        return notificationType;
    }
}
