package com.warrantrack.controller;

import com.warrantrack.dto.ApiResponse;
import com.warrantrack.dto.review.PlatformReviewRequest;
import com.warrantrack.dto.review.PlatformReviewResponse;
import com.warrantrack.dto.review.PlatformReviewSummaryResponse;
import com.warrantrack.security.UserPrincipal;
import com.warrantrack.service.PlatformReviewService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api")
public class ReviewController {

    private final PlatformReviewService platformReviewService;

    public ReviewController(PlatformReviewService platformReviewService) {
        this.platformReviewService = platformReviewService;
    }

    @GetMapping("/public/reviews")
    public ResponseEntity<ApiResponse<PlatformReviewSummaryResponse>> getPublicReviews() {
        return ResponseEntity.ok(ApiResponse.success(platformReviewService.getPublicReviewSummary()));
    }

    @GetMapping("/reviews/me")
    public ResponseEntity<ApiResponse<PlatformReviewResponse>> getMyReview(
            @AuthenticationPrincipal UserPrincipal principal) {
        return ResponseEntity.ok(ApiResponse.success(platformReviewService.getMyReview(principal.getId())));
    }

    @PostMapping("/reviews")
    public ResponseEntity<ApiResponse<PlatformReviewResponse>> submitOrUpdateReview(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody PlatformReviewRequest request) {
        PlatformReviewResponse response = platformReviewService.submitOrUpdateReview(principal.getId(), request);
        return ResponseEntity.ok(ApiResponse.success("Thank you for sharing your review!", response));
    }

    @DeleteMapping("/reviews/me")
    public ResponseEntity<ApiResponse<String>> deleteMyReview(
            @AuthenticationPrincipal UserPrincipal principal) {
        platformReviewService.deleteMyReview(principal.getId());
        return ResponseEntity.ok(ApiResponse.success("Your review has been removed", "DELETED"));
    }

    @DeleteMapping("/reviews/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<String>> deleteReviewAsAdmin(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable String id) {
        platformReviewService.deleteReviewAsAdmin(principal.getId(), principal.getEmail(), id);
        return ResponseEntity.ok(ApiResponse.success("Review removed by administrator", "DELETED"));
    }
}
