package com.warrantrack.service;

import com.warrantrack.dto.retailer.RetailerResponse;
import com.warrantrack.dto.retailer.RetailerStatusUpdateRequest;
import com.warrantrack.exception.BadRequestException;
import com.warrantrack.exception.ResourceNotFoundException;
import com.warrantrack.model.Retailer;
import com.warrantrack.model.enums.ApprovalStatus;
import com.warrantrack.model.enums.NotificationType;
import com.warrantrack.repository.*;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class AdminServiceTest {

    @Mock
    private RetailerRepository retailerRepository;
    @Mock
    private UserRepository userRepository;
    @Mock
    private ProductRepository productRepository;
    @Mock
    private PurchaseRepository purchaseRepository;
    @Mock
    private WarrantyRepository warrantyRepository;
    @Mock
    private ClaimRepository claimRepository;
    @Mock
    private NotificationService notificationService;
    @Mock
    private AuditService auditService;
    @Mock
    private RetailerService retailerService;

    @InjectMocks
    private AdminService adminService;

    private Retailer pendingRetailer;

    @BeforeEach
    void setUp() {
        pendingRetailer = Retailer.builder()
                .id("ret-1")
                .userId("user-ret-1")
                .businessName("Apex Electronics")
                .approvalStatus(ApprovalStatus.PENDING)
                .build();
    }

    @Test
    @DisplayName("updateRetailerStatus approves retailer, notifies user, and logs audit action")
    void updateRetailerStatus_Approve() {
        RetailerStatusUpdateRequest req = new RetailerStatusUpdateRequest();
        req.setStatus(ApprovalStatus.APPROVED);

        when(retailerRepository.findById("ret-1")).thenReturn(Optional.of(pendingRetailer));
        when(retailerRepository.save(any(Retailer.class))).thenAnswer(inv -> inv.getArgument(0));
        when(retailerService.mapToResponse(any(Retailer.class)))
                .thenReturn(RetailerResponse.builder().id("ret-1").approvalStatus(ApprovalStatus.APPROVED).build());

        RetailerResponse res = adminService.updateRetailerStatus("ret-1", req, "admin-1", "admin@warrantrack.com");

        assertEquals(ApprovalStatus.APPROVED, res.getApprovalStatus());
        assertEquals(ApprovalStatus.APPROVED, pendingRetailer.getApprovalStatus());
        assertEquals("admin@warrantrack.com", pendingRetailer.getApprovedBy());
        verify(notificationService).sendNotification(eq("user-ret-1"), eq(NotificationType.RETAILER_APPROVED), anyString(), eq("ret-1"), eq("Retailer"));
        verify(auditService).logAction(eq("admin-1"), eq("admin@warrantrack.com"), eq("UPDATE_RETAILER_STATUS"), eq("Retailer"), eq("ret-1"), anyString());
    }

    @Test
    @DisplayName("updateRetailerStatus requires reason when rejecting or suspending")
    void updateRetailerStatus_RejectOrSuspendWithoutReason_Throws() {
        when(retailerRepository.findById("ret-1")).thenReturn(Optional.of(pendingRetailer));

        RetailerStatusUpdateRequest rejectReq = new RetailerStatusUpdateRequest();
        rejectReq.setStatus(ApprovalStatus.REJECTED);
        rejectReq.setReason("  ");

        assertThrows(BadRequestException.class,
                () -> adminService.updateRetailerStatus("ret-1", rejectReq, "admin-1", "admin@warrantrack.com"));

        RetailerStatusUpdateRequest suspendReq = new RetailerStatusUpdateRequest();
        suspendReq.setStatus(ApprovalStatus.SUSPENDED);

        assertThrows(BadRequestException.class,
                () -> adminService.updateRetailerStatus("ret-1", suspendReq, "admin-1", "admin@warrantrack.com"));
    }

    @Test
    @DisplayName("getRetailerById throws ResourceNotFoundException when missing")
    void getRetailerById_NotFound() {
        when(retailerRepository.findById("missing")).thenReturn(Optional.empty());
        assertThrows(ResourceNotFoundException.class, () -> adminService.getRetailerById("missing"));
    }
}
