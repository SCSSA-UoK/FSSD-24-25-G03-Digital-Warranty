package com.warrantrack.service;

import com.warrantrack.model.Retailer;
import com.warrantrack.model.User;
import com.warrantrack.model.Warranty;
import com.warrantrack.model.enums.AccountStatus;
import com.warrantrack.model.enums.NotificationType;
import com.warrantrack.model.enums.WarrantyReminderMilestone;
import com.warrantrack.model.enums.WarrantyStatus;
import com.warrantrack.repository.RetailerRepository;
import com.warrantrack.repository.UserRepository;
import com.warrantrack.repository.WarrantyRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDate;
import java.util.Collections;
import java.util.HashSet;
import java.util.List;
import java.util.Optional;
import java.util.Set;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class WarrantyReminderSchedulerTest {

    @Mock
    private WarrantyRepository warrantyRepository;
    @Mock
    private UserRepository userRepository;
    @Mock
    private RetailerRepository retailerRepository;
    @Mock
    private NotificationService notificationService;
    @Mock
    private EmailService emailService;

    @InjectMocks
    private WarrantyReminderScheduler scheduler;

    private LocalDate today;
    private User activeCustomer;
    private Retailer retailer;

    @BeforeEach
    void setUp() {
        today = LocalDate.of(2026, 12, 6);

        activeCustomer = new User();
        activeCustomer.setId("cust-1");
        activeCustomer.setName("Nimal Perera");
        activeCustomer.setEmail("nimal@example.com");
        activeCustomer.setAccountStatus(AccountStatus.ACTIVE);

        retailer = Retailer.builder()
                .id("ret-1")
                .businessName("Apex Electronics")
                .build();
    }

    private Warranty buildWarranty(String id, LocalDate startDate, LocalDate expiryDate) {
        return Warranty.builder()
                .id(id)
                .purchaseId("pur-" + id)
                .retailerId("ret-1")
                .customerId("cust-1")
                .productId("prod-1")
                .productName("Smart OLED TV")
                .serialNumber("SN-" + id)
                .startDate(startDate)
                .expiryDate(expiryDate)
                .status(WarrantyStatus.ACTIVE)
                .build();
    }

    @Test
    @DisplayName("Dispatches in-app and email reminders for 30, 7, and 1 day milestones and prevents duplicates")
    void sendsUpcomingMilestonesAndMarksSent() {
        Warranty w30 = buildWarranty("w30", today.minusMonths(11), today.plusDays(30));
        Warranty w7 = buildWarranty("w7", today.minusMonths(11), today.plusDays(7));
        Warranty w1 = buildWarranty("w1", today.minusMonths(11), today.plusDays(1));

        when(warrantyRepository.findByStatusAndExpiryDateAndCustomerIdIsNotNull(WarrantyStatus.ACTIVE, today.plusDays(30)))
                .thenReturn(List.of(w30));
        when(warrantyRepository.findByStatusAndExpiryDateAndCustomerIdIsNotNull(WarrantyStatus.ACTIVE, today.plusDays(7)))
                .thenReturn(List.of(w7));
        when(warrantyRepository.findByStatusAndExpiryDateAndCustomerIdIsNotNull(WarrantyStatus.ACTIVE, today.plusDays(1)))
                .thenReturn(List.of(w1));
        when(warrantyRepository.findByStatusAndExpiryDateBefore(WarrantyStatus.ACTIVE, today))
                .thenReturn(Collections.emptyList());

        when(userRepository.findById("cust-1")).thenReturn(Optional.of(activeCustomer));
        when(retailerRepository.findById("ret-1")).thenReturn(Optional.of(retailer));
        when(notificationService.dispatchNotification(eq("cust-1"), eq(NotificationType.WARRANTY_EXPIRING_SOON), anyString(), anyString(), eq("Warranty")))
                .thenReturn(true);
        when(emailService.sendWarrantyExpiryReminderEmail(eq("nimal@example.com"), eq("Nimal Perera"), eq("Smart OLED TV"), eq("Apex Electronics"), anyString(), any(LocalDate.class), any(WarrantyReminderMilestone.class)))
                .thenReturn(true);

        WarrantyReminderScheduler.ReminderRunSummary firstRun = scheduler.processWarrantyExpiryReminders(today);

        assertEquals(3, firstRun.inAppSent());
        assertEquals(3, firstRun.emailsSent());
        assertEquals(0, firstRun.warrantiesExpired());
        assertEquals(0, firstRun.skippedDuplicates());

        assertTrue(w30.hasReminderBeenSent("DAYS_30"));
        assertTrue(w7.hasReminderBeenSent("DAYS_7"));
        assertTrue(w1.hasReminderBeenSent("DAYS_1"));
        verify(warrantyRepository, times(3)).save(any(Warranty.class));

        // Second run on the same day must skip all already-sent milestones
        WarrantyReminderScheduler.ReminderRunSummary secondRun = scheduler.processWarrantyExpiryReminders(today);
        assertEquals(0, secondRun.inAppSent());
        assertEquals(0, secondRun.emailsSent());
        assertEquals(3, secondRun.skippedDuplicates());
    }

    @Test
    @DisplayName("Notifies customer and transitions warranty status to EXPIRED when expiry date has passed")
    void notifiesAndMarksExpiredWarranty() {
        Warranty expired = buildWarranty("wexp", today.minusYears(1), today.minusDays(1));

        when(warrantyRepository.findByStatusAndExpiryDateAndCustomerIdIsNotNull(eq(WarrantyStatus.ACTIVE), any(LocalDate.class)))
                .thenReturn(Collections.emptyList());
        when(warrantyRepository.findByStatusAndExpiryDateBefore(WarrantyStatus.ACTIVE, today))
                .thenReturn(List.of(expired));

        when(userRepository.findById("cust-1")).thenReturn(Optional.of(activeCustomer));
        when(retailerRepository.findById("ret-1")).thenReturn(Optional.of(retailer));
        when(notificationService.dispatchNotification(eq("cust-1"), eq(NotificationType.WARRANTY_EXPIRED), contains("Expired"), eq("wexp"), eq("Warranty")))
                .thenReturn(true);
        when(emailService.sendWarrantyExpiryReminderEmail("nimal@example.com", "Nimal Perera", "Smart OLED TV", "Apex Electronics", "SN-wexp", today.minusDays(1), WarrantyReminderMilestone.EXPIRED))
                .thenReturn(true);

        WarrantyReminderScheduler.ReminderRunSummary summary = scheduler.processWarrantyExpiryReminders(today);

        assertEquals(1, summary.inAppSent());
        assertEquals(1, summary.emailsSent());
        assertEquals(1, summary.warrantiesExpired());
        assertEquals(WarrantyStatus.EXPIRED, expired.getStatus());
        assertTrue(expired.hasReminderBeenSent("EXPIRED"));
        verify(warrantyRepository).save(expired);
    }

    @Test
    @DisplayName("Skips reminders for non-active warranties, invalid date spans, and inactive customers")
    void skipsInvalidWarrantiesAndInactiveCustomers() {
        Warranty inactiveStatus = buildWarranty("winact", today.minusDays(10), today.plusDays(7));
        inactiveStatus.setStatus(WarrantyStatus.EXPIRED);

        Warranty futureStart = buildWarranty("wfuture", today.plusDays(1), today.plusDays(7));
        Warranty invalidRange = buildWarranty("wbad", today.plusDays(10), today.plusDays(7));

        Warranty suspendedCustomerWarranty = buildWarranty("wsusp", today.minusDays(10), today.plusDays(7));
        suspendedCustomerWarranty.setCustomerId("cust-susp");

        Warranty expiredSuspendedWarranty = buildWarranty("wexpsusp", today.minusYears(1), today.minusDays(1));
        expiredSuspendedWarranty.setCustomerId("cust-susp");

        User suspendedCustomer = new User();
        suspendedCustomer.setId("cust-susp");
        suspendedCustomer.setAccountStatus(AccountStatus.SUSPENDED);

        when(warrantyRepository.findByStatusAndExpiryDateAndCustomerIdIsNotNull(WarrantyStatus.ACTIVE, today.plusDays(30)))
                .thenReturn(Collections.emptyList());
        when(warrantyRepository.findByStatusAndExpiryDateAndCustomerIdIsNotNull(WarrantyStatus.ACTIVE, today.plusDays(7)))
                .thenReturn(List.of(inactiveStatus, futureStart, invalidRange, suspendedCustomerWarranty));
        when(warrantyRepository.findByStatusAndExpiryDateAndCustomerIdIsNotNull(WarrantyStatus.ACTIVE, today.plusDays(1)))
                .thenReturn(Collections.emptyList());
        when(warrantyRepository.findByStatusAndExpiryDateBefore(WarrantyStatus.ACTIVE, today))
                .thenReturn(List.of(expiredSuspendedWarranty));

        when(userRepository.findById("cust-susp")).thenReturn(Optional.of(suspendedCustomer));

        WarrantyReminderScheduler.ReminderRunSummary summary = scheduler.processWarrantyExpiryReminders(today);

        assertEquals(0, summary.inAppSent());
        assertEquals(0, summary.emailsSent());
        assertEquals(1, summary.warrantiesExpired());
        assertEquals(WarrantyStatus.EXPIRED, expiredSuspendedWarranty.getStatus());
        verify(notificationService, never()).dispatchNotification(any(), any(), any(), any(), any());
        verify(emailService, never()).sendWarrantyExpiryReminderEmail(any(), any(), any(), any(), any(), any(), any());
    }

    @Test
    @DisplayName("Records milestone when email fails if in-app notification succeeds, preventing duplicate in-app alerts")
    void recordsMilestoneWhenEmailFailsAndInAppSucceeds() {
        Warranty w7 = buildWarranty("w7-nosmtp", today.minusDays(20), today.plusDays(7));
        w7.setSentReminders(new HashSet<>(Set.of("DAYS_30")));

        when(warrantyRepository.findByStatusAndExpiryDateAndCustomerIdIsNotNull(WarrantyStatus.ACTIVE, today.plusDays(30)))
                .thenReturn(Collections.emptyList());
        when(warrantyRepository.findByStatusAndExpiryDateAndCustomerIdIsNotNull(WarrantyStatus.ACTIVE, today.plusDays(7)))
                .thenReturn(List.of(w7));
        when(warrantyRepository.findByStatusAndExpiryDateAndCustomerIdIsNotNull(WarrantyStatus.ACTIVE, today.plusDays(1)))
                .thenReturn(Collections.emptyList());
        when(warrantyRepository.findByStatusAndExpiryDateBefore(WarrantyStatus.ACTIVE, today))
                .thenReturn(Collections.emptyList());

        when(userRepository.findById("cust-1")).thenReturn(Optional.of(activeCustomer));
        when(retailerRepository.findById("ret-1")).thenReturn(Optional.of(retailer));
        when(notificationService.dispatchNotification(eq("cust-1"), eq(NotificationType.WARRANTY_EXPIRING_SOON), anyString(), eq("w7-nosmtp"), eq("Warranty")))
                .thenReturn(true);
        when(emailService.sendWarrantyExpiryReminderEmail(any(), any(), any(), any(), any(), any(), eq(WarrantyReminderMilestone.DAYS_7)))
                .thenReturn(false);

        WarrantyReminderScheduler.ReminderRunSummary summary = scheduler.processWarrantyExpiryReminders(today);

        assertEquals(1, summary.inAppSent());
        assertEquals(0, summary.emailsSent());
        assertTrue(w7.hasReminderBeenSent("DAYS_7"));
        verify(warrantyRepository).save(w7);
    }
}
