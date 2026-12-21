package com.warrantrack.controller;

import com.warrantrack.dto.ApiResponse;
import com.warrantrack.dto.subscription.PlanUpgradeRequest;
import com.warrantrack.security.UserPrincipal;
import com.warrantrack.service.SubscriptionService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/retailer/subscription")
@PreAuthorize("hasRole('RETAILER')")
public class SubscriptionController {

    private final SubscriptionService subscriptionService;

    public SubscriptionController(SubscriptionService subscriptionService) {
        this.subscriptionService = subscriptionService;
    }

    @GetMapping
    public ResponseEntity<ApiResponse<Map<String, Object>>> getSubscription(
            @AuthenticationPrincipal UserPrincipal principal) {
        return ResponseEntity.ok(ApiResponse.success(subscriptionService.getRetailerSubscription(principal.getId())));
    }

    @PostMapping("/upgrade")
    public ResponseEntity<ApiResponse<Map<String, Object>>> upgradeSubscription(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody PlanUpgradeRequest request) {
        return ResponseEntity.ok(ApiResponse.success(
                "Subscription request processed",
                subscriptionService.upgradePlan(principal.getId(), request.getTier())));
    }
}
