package com.warrantrack.service;

import com.warrantrack.dto.PagedResponse;
import com.warrantrack.dto.claim.ClaimCancelRequest;
import com.warrantrack.dto.claim.ClaimDecisionRequest;
import com.warrantrack.dto.claim.ClaimResponse;
import com.warrantrack.dto.claim.ClaimSubmissionRequest;
import com.warrantrack.dto.claim.ServiceProgressRequest;
import com.warrantrack.exception.BadRequestException;
import com.warrantrack.exception.UnauthorizedException;
import com.warrantrack.model.*;
import com.warrantrack.model.enums.ClaimStatus;
import com.warrantrack.model.enums.ResolutionType;
import com.warrantrack.repository.*;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class ClaimServiceTest {

    @Mock
    private ClaimRepository claimRepository;
    @Mock
    private ClaimStatusHistoryRepository historyRepository;
    @Mock
    private WarrantyRepository warrantyRepository;
    @Mock
    private PurchaseRepository purchaseRepository;
    @Mock
    private ProductRepository productRepository;
    @Mock
    private RetailerRepository retailerRepository;
    @Mock
    private UserRepository userRepository;
    @Mock
    private RetailerService retailerService;
    @Mock
    private NotificationService notificationService;
    @Mock
    private AuditService auditService;

    @InjectMocks
    private ClaimService claimService;

    private User customer;
    private Retailer retailer;
    private Warranty warranty;

    @BeforeEach
    void setUp() {
        customer = User.builder()
                .id("cust-1")
                .name("Alice")
                .email("alice@example.com")
                .build();

        retailer = Retailer.builder()
                .id("ret-1")
                .userId("ret-user-1")
                .businessName("Apex Electronics")
                .contactEmail("support@apex.com")
                .build();

        warranty = Warranty.builder()
                .id("w-1")
                .purchaseId("pur-1")
                .retailerId("ret-1")
                .customerId("cust-1")
                .productId("prod-1")
                .productName("Smart TV")
                .startDate(LocalDate.now().minusDays(10))
                .expiryDate(LocalDate.now().plusDays(100))
                .build();
    }

    private void stubMappingDependencies() {
        when(historyRepository.findByClaimIdOrderByChangedAtAsc(anyString())).thenReturn(List.of());
        when(warrantyRepository.findById("w-1")).thenReturn(Optional.of(warranty));
        when(retailerRepository.findById("ret-1")).thenReturn(Optional.of(retailer));
        when(userRepository.findById("cust-1")).thenReturn(Optional.of(customer));
    }

    @Test
    @DisplayName("submitClaim succeeds for valid active warranty owned by customer")
    void submitClaim_Success() {
        ClaimSubmissionRequest req = new ClaimSubmissionRequest();
        req.setWarrantyId("w-1");
        req.setIssueDescription("Screen flickers on startup");

        when(userRepository.findById("cust-1")).thenReturn(Optional.of(customer));
        when(warrantyRepository.findById("w-1")).thenReturn(Optional.of(warranty));
        when(claimRepository.existsByWarrantyIdAndCurrentStatusIn(eq("w-1"), anyList())).thenReturn(false);
        when(claimRepository.save(any(Claim.class))).thenAnswer(inv -> {
            Claim c = inv.getArgument(0);
            c.setId("claim-1");
            return c;
        });
        when(retailerRepository.findById("ret-1")).thenReturn(Optional.of(retailer));
        stubMappingDependencies();

        ClaimResponse res = claimService.submitClaim("cust-1", req);

        assertEquals(ClaimStatus.SUBMITTED, res.getCurrentStatus());
        assertEquals("Screen flickers on startup", res.getIssueDescription());
        verify(notificationService).sendNotification(eq("ret-user-1"), any(), anyString(), eq("claim-1"), eq("Claim"));
    }

    @Test
    @DisplayName("submitClaim throws UnauthorizedException if customer does not own warranty")
    void submitClaim_WrongOwner_Throws() {
        ClaimSubmissionRequest req = new ClaimSubmissionRequest();
        req.setWarrantyId("w-1");
        req.setIssueDescription("Broken power button");

        when(userRepository.findById("other-cust")).thenReturn(Optional.of(customer));
        when(warrantyRepository.findById("w-1")).thenReturn(Optional.of(warranty));

        assertThrows(UnauthorizedException.class, () -> claimService.submitClaim("other-cust", req));
    }

    @Test
    @DisplayName("submitClaim throws BadRequestException if warranty is expired")
    void submitClaim_ExpiredWarranty_Throws() {
        warranty.setStartDate(LocalDate.now().minusYears(2));
        warranty.setExpiryDate(LocalDate.now().minusDays(1));

        ClaimSubmissionRequest req = new ClaimSubmissionRequest();
        req.setWarrantyId("w-1");
        req.setIssueDescription("Dead pixel");

        when(userRepository.findById("cust-1")).thenReturn(Optional.of(customer));
        when(warrantyRepository.findById("w-1")).thenReturn(Optional.of(warranty));

        assertThrows(BadRequestException.class, () -> claimService.submitClaim("cust-1", req));
    }

    @Test
    @DisplayName("submitClaim throws BadRequestException when an active claim already exists")
    void submitClaim_DuplicateActiveClaim_Throws() {
        ClaimSubmissionRequest req = new ClaimSubmissionRequest();
        req.setWarrantyId("w-1");
        req.setIssueDescription("Duplicate issue");

        when(userRepository.findById("cust-1")).thenReturn(Optional.of(customer));
        when(warrantyRepository.findById("w-1")).thenReturn(Optional.of(warranty));
        when(claimRepository.existsByWarrantyIdAndCurrentStatusIn(eq("w-1"), anyList())).thenReturn(true);

        assertThrows(BadRequestException.class, () -> claimService.submitClaim("cust-1", req));
    }

    @Test
    @DisplayName("makeDecision approves claim under review and sets resolution type")
    void makeDecision_Approve() {
        Claim claim = Claim.builder()
                .id("claim-1")
                .warrantyId("w-1")
                .retailerId("ret-1")
                .customerId("cust-1")
                .currentStatus(ClaimStatus.UNDER_REVIEW)
                .build();

        ClaimDecisionRequest decision = new ClaimDecisionRequest();
        decision.setApproved(true);
        decision.setResolutionType(ResolutionType.REPLACEMENT);
        decision.setReason("Verified hardware fault");

        when(retailerService.getApprovedRetailerByUserId("ret-user-1")).thenReturn(retailer);
        when(claimRepository.findById("claim-1")).thenReturn(Optional.of(claim));
        when(claimRepository.save(any(Claim.class))).thenAnswer(inv -> inv.getArgument(0));
        stubMappingDependencies();

        ClaimResponse res = claimService.makeDecision("ret-user-1", "claim-1", decision);

        assertEquals(ClaimStatus.APPROVED, res.getCurrentStatus());
        assertEquals(ResolutionType.REPLACEMENT, res.getResolutionType());
    }

    @Test
    @DisplayName("cancelClaim allows customer to cancel SUBMITTED claim with reason")
    void cancelClaim_Success() {
        Claim claim = Claim.builder()
                .id("claim-1")
                .warrantyId("w-1")
                .retailerId("ret-1")
                .customerId("cust-1")
                .currentStatus(ClaimStatus.SUBMITTED)
                .build();

        ClaimCancelRequest req = new ClaimCancelRequest();
        req.setReason("Issue resolved itself");

        when(claimRepository.findById("claim-1")).thenReturn(Optional.of(claim));
        when(claimRepository.save(any(Claim.class))).thenAnswer(inv -> inv.getArgument(0));
        stubMappingDependencies();

        ClaimResponse res = claimService.cancelClaim("cust-1", "claim-1", req);

        assertEquals(ClaimStatus.CANCELLED, res.getCurrentStatus());
        assertEquals("Issue resolved itself", res.getCancellationReason());
    }

    @Test
    @DisplayName("updateServiceProgress rejects claims not in APPROVED or IN_PROGRESS status")
    void updateServiceProgress_InvalidStatus_Throws() {
        Claim claim = Claim.builder()
                .id("claim-1")
                .warrantyId("w-1")
                .retailerId("ret-1")
                .customerId("cust-1")
                .currentStatus(ClaimStatus.SUBMITTED)
                .build();

        ServiceProgressRequest req = new ServiceProgressRequest();
        req.setNote("Diagnosing screen");

        when(retailerService.getApprovedRetailerByUserId("ret-user-1")).thenReturn(retailer);
        when(claimRepository.findById("claim-1")).thenReturn(Optional.of(claim));

        assertThrows(BadRequestException.class,
                () -> claimService.updateServiceProgress("ret-user-1", "claim-1", req));
        verify(claimRepository, never()).save(any());
    }

    @Test
    @DisplayName("getRetailerClaims delegates status filtering to repository before pagination")
    void getRetailerClaims_WithStatusFilter_QueriesRepositoryByStatus() {
        org.springframework.data.domain.PageRequest pageable = org.springframework.data.domain.PageRequest.of(0, 10);
        Claim approvedClaim = Claim.builder()
                .id("claim-1")
                .warrantyId("w-1")
                .retailerId("ret-1")
                .customerId("cust-1")
                .currentStatus(ClaimStatus.APPROVED)
                .build();

        when(retailerService.getRetailerByUserId("ret-user-1")).thenReturn(retailer);
        when(claimRepository.findByRetailerIdAndCurrentStatus("ret-1", ClaimStatus.APPROVED, pageable))
                .thenReturn(new org.springframework.data.domain.PageImpl<>(List.of(approvedClaim), pageable, 1));
        when(warrantyRepository.findAllById(anyIterable())).thenReturn(List.of(warranty));
        when(retailerRepository.findAllById(anyIterable())).thenReturn(List.of(retailer));
        when(userRepository.findAllById(anyIterable())).thenReturn(List.of(customer));
        when(historyRepository.findByClaimIdInOrderByChangedAtAsc(anyCollection())).thenReturn(List.of());

        PagedResponse<ClaimResponse> page = claimService.getRetailerClaims("ret-user-1", ClaimStatus.APPROVED, pageable);

        assertEquals(1, page.getTotalElements());
        assertEquals(ClaimStatus.APPROVED, page.getContent().get(0).getCurrentStatus());
        verify(claimRepository).findByRetailerIdAndCurrentStatus("ret-1", ClaimStatus.APPROVED, pageable);
        verify(claimRepository, never()).findByRetailerId(anyString(), any());
    }
}
