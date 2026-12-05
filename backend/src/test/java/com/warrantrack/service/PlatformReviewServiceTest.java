package com.warrantrack.service;

import com.warrantrack.dto.review.PlatformReviewRequest;
import com.warrantrack.dto.review.PlatformReviewResponse;
import com.warrantrack.dto.review.PlatformReviewSummaryResponse;
import com.warrantrack.exception.BadRequestException;
import com.warrantrack.exception.ResourceNotFoundException;
import com.warrantrack.model.PlatformReview;
import com.warrantrack.model.Retailer;
import com.warrantrack.model.User;
import com.warrantrack.model.enums.Role;
import com.warrantrack.repository.PlatformReviewRepository;
import com.warrantrack.repository.RetailerRepository;
import com.warrantrack.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.Set;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class PlatformReviewServiceTest {

    @Mock
    private PlatformReviewRepository reviewRepository;

    @Mock
    private UserRepository userRepository;

    @Mock
    private RetailerRepository retailerRepository;

    @Mock
    private AuditService auditService;

    @InjectMocks
    private PlatformReviewService reviewService;

    private User customerUser;
    private User retailerUser;
    private Retailer retailer;

    @BeforeEach
    void setUp() {
        customerUser = User.builder()
                .id("user-1")
                .name("Ayesha K.")
                .email("ayesha@example.com")
                .role(Role.CUSTOMER)
                .profilePictureUrl("/api/public/files/profiles/ayesha.jpg")
                .build();

        retailerUser = User.builder()
                .id("user-2")
                .name("Marcus Vance")
                .email("marcus@apextech.com")
                .role(Role.RETAILER)
                .build();

        retailer = new Retailer();
        retailer.setId("ret-1");
        retailer.setUserId("user-2");
        retailer.setBusinessName("Apex Sound & Tech");
        retailer.setProfilePictureUrl("/api/public/files/profiles/apex.png");
    }

    @Test
    void submitOrUpdateReview_createsNewCustomerReview() {
        when(userRepository.findById("user-1")).thenReturn(Optional.of(customerUser));
        when(reviewRepository.findByUserId("user-1")).thenReturn(Optional.empty());
        when(reviewRepository.save(any(PlatformReview.class))).thenAnswer(inv -> {
            PlatformReview saved = inv.getArgument(0);
            saved.setId("rev-1");
            return saved;
        });

        PlatformReviewRequest req = new PlatformReviewRequest(5, "  Super smooth digital warranty vault and fast claim tracking!  ");
        PlatformReviewResponse res = reviewService.submitOrUpdateReview("user-1", req);

        assertEquals("rev-1", res.getId());
        assertEquals("Ayesha K.", res.getAuthorName());
        assertEquals("Verified Customer", res.getAuthorRoleLabel());
        assertEquals("/api/public/files/profiles/ayesha.jpg", res.getAuthorProfilePictureUrl());
        assertEquals(5, res.getRating());
        assertEquals("Super smooth digital warranty vault and fast claim tracking!", res.getComment());
        assertNotNull(res.getCreatedAt());
        verify(auditService).logAction(eq("user-1"), eq("ayesha@example.com"), eq("PLATFORM_REVIEW_SUBMITTED"), eq("PLATFORM_REVIEW"), eq("rev-1"), anyString());
    }

    @Test
    void submitOrUpdateReview_updatesExistingRetailerReviewWithBusinessName() {
        PlatformReview existing = new PlatformReview();
        existing.setId("rev-2");
        existing.setUserId("user-2");
        existing.setRating(4);
        existing.setComment("Original retailer review comment.");
        existing.setCreatedAt(Instant.parse("2026-01-01T00:00:00Z"));

        when(userRepository.findById("user-2")).thenReturn(Optional.of(retailerUser));
        when(retailerRepository.findByUserId("user-2")).thenReturn(Optional.of(retailer));
        when(reviewRepository.findByUserId("user-2")).thenReturn(Optional.of(existing));
        when(reviewRepository.save(any(PlatformReview.class))).thenAnswer(inv -> inv.getArgument(0));

        PlatformReviewRequest req = new PlatformReviewRequest(5, "Eliminated disputed warranty claims for our electronics store!");
        PlatformReviewResponse res = reviewService.submitOrUpdateReview("user-2", req);

        assertEquals("rev-2", res.getId());
        assertEquals("Retail Partner · Apex Sound & Tech", res.getAuthorRoleLabel());
        assertEquals("/api/public/files/profiles/apex.png", res.getAuthorProfilePictureUrl());
        assertEquals(5, res.getRating());
        assertEquals(Instant.parse("2026-01-01T00:00:00Z"), res.getCreatedAt());
        verify(auditService).logAction(eq("user-2"), eq("marcus@apextech.com"), eq("PLATFORM_REVIEW_UPDATED"), eq("PLATFORM_REVIEW"), eq("rev-2"), anyString());
    }

    @Test
    void submitOrUpdateReview_rejectsShortTrimmedComment() {
        when(userRepository.findById("user-1")).thenReturn(Optional.of(customerUser));

        PlatformReviewRequest req = new PlatformReviewRequest(5, "   ok   ");
        assertThrows(BadRequestException.class, () -> reviewService.submitOrUpdateReview("user-1", req));
    }

    @Test
    void getPublicReviewSummary_computesAverageAndBreakdownAndEnrichesAuthors() {
        PlatformReview r1 = new PlatformReview("rev-1", "user-1", "Old Name", Role.CUSTOMER, "Verified Customer", null, 5, "Loved how effortless the QR pass is.", Instant.now(), Instant.now());
        PlatformReview r2 = new PlatformReview("rev-2", "user-2", "Marcus Vance", Role.RETAILER, "Retail Store Owner", null, 4, "Very reliable warranty issuance workflow.", Instant.now(), Instant.now());

        when(reviewRepository.findAllByOrderByUpdatedAtDesc()).thenReturn(List.of(r1, r2));
        when(userRepository.findAllById(Set.of("user-1", "user-2"))).thenReturn(List.of(customerUser, retailerUser));
        when(retailerRepository.findByUserIdIn(Set.of("user-1", "user-2"))).thenReturn(List.of(retailer));

        PlatformReviewSummaryResponse summary = reviewService.getPublicReviewSummary();

        assertEquals(2L, summary.getTotalReviews());
        assertEquals(4.5, summary.getAverageRating());
        assertEquals(1L, summary.getRatingBreakdown().get(5));
        assertEquals(1L, summary.getRatingBreakdown().get(4));
        assertEquals(0L, summary.getRatingBreakdown().get(3));
        assertEquals("Ayesha K.", summary.getReviews().get(0).getAuthorName());
        assertEquals("Retail Partner · Apex Sound & Tech", summary.getReviews().get(1).getAuthorRoleLabel());
    }

    @Test
    void getMyReview_returnsNullWhenNotSubmitted() {
        when(reviewRepository.findByUserId("user-1")).thenReturn(Optional.empty());
        assertNull(reviewService.getMyReview("user-1"));
    }

    @Test
    void deleteMyReview_deletesReviewAndLogsAudit() {
        PlatformReview existing = new PlatformReview();
        existing.setId("rev-1");
        existing.setUserId("user-1");

        when(reviewRepository.findByUserId("user-1")).thenReturn(Optional.of(existing));
        when(userRepository.findById("user-1")).thenReturn(Optional.of(customerUser));

        reviewService.deleteMyReview("user-1");

        verify(reviewRepository).delete(existing);
        verify(auditService).logAction(eq("user-1"), eq("ayesha@example.com"), eq("PLATFORM_REVIEW_DELETED"), eq("PLATFORM_REVIEW"), eq("rev-1"), anyString());
    }

    @Test
    void deleteMyReview_throwsWhenReviewMissing() {
        when(reviewRepository.findByUserId("user-1")).thenReturn(Optional.empty());
        assertThrows(ResourceNotFoundException.class, () -> reviewService.deleteMyReview("user-1"));
    }
}
