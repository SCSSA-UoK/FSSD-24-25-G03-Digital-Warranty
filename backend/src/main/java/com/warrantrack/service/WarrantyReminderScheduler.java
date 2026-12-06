package com.warrantrack.service;

import com.warrantrack.model.Retailer;
import com.warrantrack.model.User;
import com.warrantrack.model.Warranty;
import com.warrantrack.model.enums.AccountStatus;
import com.warrantrack.model.enums.WarrantyReminderMilestone;
import com.warrantrack.model.enums.WarrantyStatus;
import com.warrantrack.repository.RetailerRepository;
import com.warrantrack.repository.UserRepository;
import com.warrantrack.repository.WarrantyRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Component
public class WarrantyReminderScheduler {

    private static final Logger log = LoggerFactory.getLogger(WarrantyReminderScheduler.class);
    private static final DateTimeFormatter MESSAGE_DATE_FORMAT = DateTimeFormatter.ofPattern("MMM d, yyyy");
    private static final List<WarrantyReminderMilestone> UPCOMING_MILESTONES = List.of(
            WarrantyReminderMilestone.DAYS_30,
            WarrantyReminderMilestone.DAYS_7,
            WarrantyReminderMilestone.DAYS_1
    );

    private final WarrantyRepository warrantyRepository;
    private final UserRepository userRepository;
    private final RetailerRepository retailerRepository;
    private final NotificationService notificationService;
    private final EmailService emailService;

    public WarrantyReminderScheduler(
            WarrantyRepository warrantyRepository,
            UserRepository userRepository,
            RetailerRepository retailerRepository,
            NotificationService notificationService,
            EmailService emailService
    ) {
        this.warrantyRepository = warrantyRepository;
        this.userRepository = userRepository;
        this.retailerRepository = retailerRepository;
        this.notificationService = notificationService;
        this.emailService = emailService;
    }

    public record ReminderRunSummary(
            int inAppSent,
            int emailsSent,
            int warrantiesExpired,
            int skippedDuplicates
    ) {}

    /**
     * Runs daily (default 9:00 AM) to send 30-day, 7-day, 1-day, and expiry notifications
     * for valid, active warranties while transitioning newly elapsed warranties to EXPIRED.
     */
    @Scheduled(cron = "${app.warranty.reminder-cron:0 0 9 * * ?}")
    public void sendWarrantyExpiryReminders() {
        processWarrantyExpiryReminders(LocalDate.now());
    }

    public ReminderRunSummary processWarrantyExpiryReminders(LocalDate today) {
        log.info("Running daily warranty expiry reminder check for {}", today);

        Map<String, String> retailerNameCache = new HashMap<>();
        int inAppSent = 0;
        int emailsSent = 0;
        int skippedDuplicates = 0;

        for (WarrantyReminderMilestone milestone : UPCOMING_MILESTONES) {
            LocalDate targetExpiryDate = today.plusDays(milestone.getDaysBeforeExpiry());
            List<Warranty> candidates = warrantyRepository.findByStatusAndExpiryDateAndCustomerIdIsNotNull(
                    WarrantyStatus.ACTIVE,
                    targetExpiryDate
            );

            for (Warranty warranty : candidates) {
                try {
                    if (!isEligibleForUpcomingReminder(warranty, today)) {
                        continue;
                    }
                    if (warranty.hasReminderBeenSent(milestone.name())) {
                        skippedDuplicates++;
                        continue;
                    }

                    User customer = resolveActiveCustomer(warranty.getCustomerId());
                    if (customer == null) {
                        continue;
                    }

                    String retailerName = resolveRetailerName(warranty.getRetailerId(), retailerNameCache);
                    String inAppMessage = buildInAppMessage(warranty, milestone);

                    boolean inAppOk = notificationService.dispatchNotification(
                            customer.getId(),
                            milestone.getNotificationType(),
                            inAppMessage,
                            warranty.getId(),
                            "Warranty"
                    );
                    if (inAppOk) {
                        inAppSent++;
                    }

                    boolean emailOk = false;
                    if (customer.getEmail() != null && !customer.getEmail().isBlank()) {
                        emailOk = emailService.sendWarrantyExpiryReminderEmail(
                                customer.getEmail(),
                                customer.getName(),
                                warranty.getProductName(),
                                retailerName,
                                warranty.getSerialNumber(),
                                warranty.getExpiryDate(),
                                milestone
                        );
                        if (emailOk) {
                            emailsSent++;
                        }
                    }

                    if (inAppOk || emailOk) {
                        warranty.markReminderSent(milestone.name());
                        warrantyRepository.save(warranty);
                    }
                } catch (Exception ex) {
                    log.warn("Failed processing {} reminder for warranty {}: {}",
                            milestone.name(), warranty.getId(), ex.getMessage());
                }
            }
        }

        int warrantiesExpired = 0;
        List<Warranty> newlyExpired = warrantyRepository.findByStatusAndExpiryDateBefore(
                WarrantyStatus.ACTIVE,
                today
        );

        for (Warranty warranty : newlyExpired) {
            try {
                if (warranty.getExpiryDate() == null ||
                        (warranty.getStartDate() != null && warranty.getExpiryDate().isBefore(warranty.getStartDate()))) {
                    continue;
                }

                WarrantyReminderMilestone expiredMilestone = WarrantyReminderMilestone.EXPIRED;
                if (warranty.getCustomerId() != null && !warranty.getCustomerId().isBlank()) {
                    if (warranty.hasReminderBeenSent(expiredMilestone.name())) {
                        skippedDuplicates++;
                    } else {
                        User customer = resolveActiveCustomer(warranty.getCustomerId());
                        if (customer != null) {
                            String retailerName = resolveRetailerName(warranty.getRetailerId(), retailerNameCache);
                            String inAppMessage = buildInAppMessage(warranty, expiredMilestone);

                            boolean inAppOk = notificationService.dispatchNotification(
                                    customer.getId(),
                                    expiredMilestone.getNotificationType(),
                                    inAppMessage,
                                    warranty.getId(),
                                    "Warranty"
                            );
                            if (inAppOk) {
                                inAppSent++;
                            }

                            boolean emailOk = false;
                            if (customer.getEmail() != null && !customer.getEmail().isBlank()) {
                                emailOk = emailService.sendWarrantyExpiryReminderEmail(
                                        customer.getEmail(),
                                        customer.getName(),
                                        warranty.getProductName(),
                                        retailerName,
                                        warranty.getSerialNumber(),
                                        warranty.getExpiryDate(),
                                        expiredMilestone
                                );
                                if (emailOk) {
                                    emailsSent++;
                                }
                            }

                            if (inAppOk || emailOk) {
                                warranty.markReminderSent(expiredMilestone.name());
                            }
                        }
                    }
                }

                warranty.setStatus(WarrantyStatus.EXPIRED);
                warrantyRepository.save(warranty);
                warrantiesExpired++;
            } catch (Exception ex) {
                log.warn("Failed processing expiry transition for warranty {}: {}", warranty.getId(), ex.getMessage());
            }
        }

        ReminderRunSummary summary = new ReminderRunSummary(
                inAppSent,
                emailsSent,
                warrantiesExpired,
                skippedDuplicates
        );
        log.info("Warranty expiry check complete: inAppSent={}, emailsSent={}, warrantiesExpired={}, skippedDuplicates={}",
                inAppSent, emailsSent, warrantiesExpired, skippedDuplicates);
        return summary;
    }

    private boolean isEligibleForUpcomingReminder(Warranty warranty, LocalDate today) {
        if (warranty.getStatus() != WarrantyStatus.ACTIVE) {
            return false;
        }
        if (warranty.getCustomerId() == null || warranty.getCustomerId().isBlank()) {
            return false;
        }
        if (warranty.getStartDate() == null || warranty.getExpiryDate() == null) {
            return false;
        }
        if (warranty.getExpiryDate().isBefore(warranty.getStartDate())) {
            return false;
        }
        if (today.isBefore(warranty.getStartDate()) || warranty.getExpiryDate().isBefore(today)) {
            return false;
        }
        return true;
    }

    private User resolveActiveCustomer(String customerId) {
        if (customerId == null || customerId.isBlank()) {
            return null;
        }
        return userRepository.findById(customerId)
                .filter(user -> user.getAccountStatus() == AccountStatus.ACTIVE)
                .orElse(null);
    }

    private String resolveRetailerName(String retailerId, Map<String, String> cache) {
        if (retailerId == null || retailerId.isBlank()) {
            return "Authorized Retailer";
        }
        return cache.computeIfAbsent(retailerId, id -> retailerRepository.findById(id)
                .map(Retailer::getBusinessName)
                .filter(name -> !name.isBlank())
                .orElse("Authorized Retailer"));
    }

    private String buildInAppMessage(Warranty warranty, WarrantyReminderMilestone milestone) {
        String productName = warranty.getProductName() != null && !warranty.getProductName().isBlank()
                ? warranty.getProductName()
                : "your product";
        String dateText = warranty.getExpiryDate() != null
                ? warranty.getExpiryDate().format(MESSAGE_DATE_FORMAT)
                : "";

        return switch (milestone) {
            case DAYS_30 -> String.format(
                    "Warranty Reminder (30 Days Left): Your warranty for '%s' expires on %s.",
                    productName, dateText
            );
            case DAYS_7 -> String.format(
                    "Warranty Reminder (7 Days Left): Your warranty for '%s' expires on %s. Submit any needed claims before coverage ends.",
                    productName, dateText
            );
            case DAYS_1 -> String.format(
                    "Urgent Warranty Reminder (Expires Tomorrow): Your warranty for '%s' expires on %s.",
                    productName, dateText
            );
            case EXPIRED -> String.format(
                    "Warranty Expired: Your warranty coverage for '%s' ended on %s.",
                    productName, dateText
            );
        };
    }
}
