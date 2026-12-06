package com.warrantrack.dto.review;

import java.util.List;
import java.util.Map;

public class PlatformReviewSummaryResponse {

    private double averageRating;
    private long totalReviews;
    private Map<Integer, Long> ratingBreakdown;
    private List<PlatformReviewResponse> reviews;

    public PlatformReviewSummaryResponse() {
    }

    public PlatformReviewSummaryResponse(double averageRating, long totalReviews,
                                         Map<Integer, Long> ratingBreakdown,
                                         List<PlatformReviewResponse> reviews) {
        this.averageRating = averageRating;
        this.totalReviews = totalReviews;
        this.ratingBreakdown = ratingBreakdown;
        this.reviews = reviews;
    }

    public double getAverageRating() {
        return averageRating;
    }

    public void setAverageRating(double averageRating) {
        this.averageRating = averageRating;
    }

    public long getTotalReviews() {
        return totalReviews;
    }

    public void setTotalReviews(long totalReviews) {
        this.totalReviews = totalReviews;
    }

    public Map<Integer, Long> getRatingBreakdown() {
        return ratingBreakdown;
    }

    public void setRatingBreakdown(Map<Integer, Long> ratingBreakdown) {
        this.ratingBreakdown = ratingBreakdown;
    }

    public List<PlatformReviewResponse> getReviews() {
        return reviews;
    }

    public void setReviews(List<PlatformReviewResponse> reviews) {
        this.reviews = reviews;
    }
}
