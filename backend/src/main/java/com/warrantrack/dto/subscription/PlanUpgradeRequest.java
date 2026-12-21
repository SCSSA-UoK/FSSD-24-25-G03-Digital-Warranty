package com.warrantrack.dto.subscription;

import com.warrantrack.model.enums.SubscriptionTier;
import jakarta.validation.constraints.NotNull;

public class PlanUpgradeRequest {

    @NotNull(message = "Target subscription tier is required")
    private SubscriptionTier tier;

    public SubscriptionTier getTier() {
        return tier;
    }

    public void setTier(SubscriptionTier tier) {
        this.tier = tier;
    }
}
