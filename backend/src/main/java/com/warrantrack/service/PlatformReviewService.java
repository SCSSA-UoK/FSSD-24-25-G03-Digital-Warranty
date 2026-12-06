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
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.stream.Collectors;

@Service
public class PlatformReviewService {

    private final PlatformReviewRepository reviewRepository;
    private final UserRepository userRepository;
    private final RetailerRepository retailerRepository;
    private final AuditService auditService;

    public PlatformReviewService(PlatformReviewRepository reviewRepository,
                                 UserRepository userRepository,
                                 RetailerRepository retailerRepository,
                                 AuditService auditService) {
        this.reviewRepository = reviewRepository;
        this.userRepository = userRepository;
        this.retailerRepository = retailerRepository;
        this.auditService = auditService;
    }

    public PlatformReviewSummaryResponse getPublicReviewSummary() {
        List<PlatformReview> allReviews = reviewRepository.findAllByOrderByUpdatedAtDesc();

        Map<Integer, Long> breakdown = new LinkedHashMap<>();
        for (int star = 5; star >= 1; star--) {
            breakdown.put(star, 0L);
        }

        long total = allReviews.size();
        long sumRatings = 0L;
        for (PlatformReview review : allReviews) {
            int clamped = Math.max(1, Math.min(5, review.getRating()));
            sumRatings += clamped;
            breakdown.put(clamped, breakdown.getOrDefault(clamped, 0L) + 1L);
        }

        double average = total > 0
                ? Math.round(((double) sumRatings / total) * 10.0) / 10.0
                : 0.0;

        Map<String, User> usersById = new HashMap<>();
        Map<String, Retailer> retailersByUserId = new HashMap<>();

        if (!allReviews.isEmpty()) {
            Set<String> userIds = allReviews.stream()
                    .map(PlatformReview::getUserId)
                    .filter(id -> id != null && !id.isBlank())
                    .collect(Collectors.toSet());

            if (!userIds.isEmpty()) {
                userRepository.findAllById(userIds)
                        .forEach(user -> usersById.put(user.getId(), user));
                retailerRepository.findByUserIdIn(userIds)
                        .forEach(retailer -> retailersByUserId.put(retailer.getUserId(), retailer));
            }
        }

        List<PlatformReviewResponse> responses = allReviews.stream()
                .map(review -> mapToResponse(
                        review,
                        usersById.get(review.getUserId()),
                        retailersByUserId.get(review.getUserId())
                ))
                .toList();

        return new PlatformReviewSummaryResponse(average, total, breakdown, responses);
    }

    public PlatformReviewResponse getMyReview(String userId) {
        return reviewRepository.findByUserId(userId)
                .map(review -> {
                    User user = userRepository.findById(userId).orElse(null);
                    Retailer retailer = (user != null && user.getRole() == Role.RETAILER)
                            ? retailerRepository.findByUserId(userId).orElse(null)
                            : null;
                    return mapToResponse(review, user, retailer);
                })
                .orElse(null);
    }

    public PlatformReviewResponse submitOrUpdateReview(String userId, PlatformReviewRequest request) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        String trimmedComment = request.getComment() == null ? "" : request.getComment().trim();
        if (trimmedComment.length() < 3) {
            throw new BadRequestException("Review must be at least 3 characters long");
        }
        if (trimmedComment.length() > 500) {
            throw new BadRequestException("Review cannot exceed 500 characters");
        }

        Retailer retailer = user.getRole() == Role.RETAILER
                ? retailerRepository.findByUserId(userId).orElse(null)
                : null;

        Optional<PlatformReview> existingOpt = reviewRepository.findByUserId(userId);
        boolean isUpdate = existingOpt.isPresent();
        Instant now = Instant.now();

        PlatformReview review = existingOpt.orElseGet(PlatformReview::new);
        review.setUserId(user.getId());
        review.setAuthorName(resolveAuthorName(user));
        review.setAuthorRole(user.getRole());
        review.setAuthorRoleLabel(resolveRoleLabel(user.getRole(), retailer));
        review.setAuthorProfilePictureUrl(resolveProfilePictureUrl(user, retailer));
        review.setRating(request.getRating());
        review.setComment(trimmedComment);
        if (!isUpdate || review.getCreatedAt() == null) {
            review.setCreatedAt(now);
        }
        review.setUpdatedAt(now);

        PlatformReview saved = reviewRepository.save(review);

        auditService.logAction(
                user.getId(),
                user.getEmail(),
                isUpdate ? "PLATFORM_REVIEW_UPDATED" : "PLATFORM_REVIEW_SUBMITTED",
                "PLATFORM_REVIEW",
                saved.getId(),
                "Rating: " + saved.getRating() + "/5"
        );

        return mapToResponse(saved, user, retailer);
    }

    public void deleteMyReview(String userId) {
        PlatformReview review = reviewRepository.findByUserId(userId)
                .orElseThrow(() -> new ResourceNotFoundException("You have not submitted a review yet"));

        User user = userRepository.findById(userId).orElse(null);
        reviewRepository.delete(review);

        auditService.logAction(
                userId,
                user != null ? user.getEmail() : "unknown",
                "PLATFORM_REVIEW_DELETED",
                "PLATFORM_REVIEW",
                review.getId(),
                "User deleted their platform review"
        );
    }

    public void deleteReviewAsAdmin(String adminId, String adminEmail, String reviewId) {
        PlatformReview review = reviewRepository.findById(reviewId)
                .orElseThrow(() -> new ResourceNotFoundException("Review not found"));

        reviewRepository.delete(review);

        auditService.logAction(
                adminId,
                adminEmail,
                "PLATFORM_REVIEW_REMOVED_BY_ADMIN",
                "PLATFORM_REVIEW",
                reviewId,
                "Admin removed review authored by " + review.getAuthorName()
        );
    }

    private PlatformReviewResponse mapToResponse(PlatformReview review, User user, Retailer retailer) {
        String authorName = user != null ? resolveAuthorName(user) : review.getAuthorName();
        Role role = user != null && user.getRole() != null ? user.getRole() : review.getAuthorRole();
        String roleLabel = user != null
                ? resolveRoleLabel(role, retailer)
                : review.getAuthorRoleLabel();
        String avatarUrl = user != null
                ? resolveProfilePictureUrl(user, retailer)
                : review.getAuthorProfilePictureUrl();

        Instant effectiveUpdatedAt = review.getUpdatedAt() != null
                ? review.getUpdatedAt()
                : review.getCreatedAt();

        return new PlatformReviewResponse(
                review.getId(),
                review.getUserId(),
                authorName,
                role,
                roleLabel,
                avatarUrl,
                review.getRating(),
                review.getComment(),
                review.getCreatedAt(),
                effectiveUpdatedAt
        );
    }

    private String resolveAuthorName(User user) {
        if (user.getName() != null && !user.getName().isBlank()) {
            return user.getName().trim();
        }
        return "WarranTrack Member";
    }

    private String resolveRoleLabel(Role role, Retailer retailer) {
        if (role == Role.RETAILER) {
            if (retailer != null && retailer.getBusinessName() != null && !retailer.getBusinessName().isBlank()) {
                return "Retail Partner · " + retailer.getBusinessName().trim();
            }
            return "Retail Store Owner";
        }
        if (role == Role.ADMIN) {
            return "Platform Administrator";
        }
        return "Verified Customer";
    }

    private String resolveProfilePictureUrl(User user, Retailer retailer) {
        if (retailer != null && retailer.getProfilePictureUrl() != null && !retailer.getProfilePictureUrl().isBlank()) {
            return retailer.getProfilePictureUrl();
        }
        if (user.getProfilePictureUrl() != null && !user.getProfilePictureUrl().isBlank()) {
            return user.getProfilePictureUrl();
        }
        return null;
    }
}
