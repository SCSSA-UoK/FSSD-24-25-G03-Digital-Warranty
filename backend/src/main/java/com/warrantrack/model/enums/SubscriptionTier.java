package com.warrantrack.model.enums;

public enum SubscriptionTier {
    STARTER("Starter", 0, 50, 50),
    PRO("Pro", 5500, -1, -1),
    BUSINESS("Business", 18000, -1, -1);

    private final String displayName;
    private final int monthlyPriceLkr;
    private final int monthlyBillLimit; // -1 = unlimited
    private final int productLimit;     // -1 = unlimited

    SubscriptionTier(String displayName, int monthlyPriceLkr, int monthlyBillLimit, int productLimit) {
        this.displayName = displayName;
        this.monthlyPriceLkr = monthlyPriceLkr;
        this.monthlyBillLimit = monthlyBillLimit;
        this.productLimit = productLimit;
    }

    public String getDisplayName() {
        return displayName;
    }

    public int getMonthlyPriceLkr() {
        return monthlyPriceLkr;
    }

    public int getMonthlyBillLimit() {
        return monthlyBillLimit;
    }

    public int getProductLimit() {
        return productLimit;
    }
}
