package com.warrantrack.service;

import com.warrantrack.model.Retailer;
import com.warrantrack.model.enums.SubscriptionTier;
import com.warrantrack.repository.BillRepository;
import com.warrantrack.repository.ProductRepository;
import com.warrantrack.repository.RetailerRepository;
import com.warrantrack.repository.WarrantyRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.HexFormat;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;

@Service
public class SubscriptionService {

    private final RetailerService retailerService;
    private final RetailerRepository retailerRepository;
    private final BillRepository billRepository;
    private final ProductRepository productRepository;
    private final WarrantyRepository warrantyRepository;
    private final AuditService auditService;

    @Value("${app.payhere.merchant-id:}")
    private String payHereMerchantId;

    @Value("${app.payhere.merchant-secret:}")
    private String payHereMerchantSecret;

    @Value("${app.payhere.sandbox:true}")
    private boolean payHereSandbox;

    @Value("${app.frontend-url:http://localhost:5173}")
    private String frontendUrl;

    public SubscriptionService(
            RetailerService retailerService,
            RetailerRepository retailerRepository,
            BillRepository billRepository,
            ProductRepository productRepository,
            WarrantyRepository warrantyRepository,
            AuditService auditService) {
        this.retailerService = retailerService;
        this.retailerRepository = retailerRepository;
        this.billRepository = billRepository;
        this.productRepository = productRepository;
        this.warrantyRepository = warrantyRepository;
        this.auditService = auditService;
    }

    public Map<String, Object> getRetailerSubscription(String userId) {
        Retailer retailer = retailerService.getRetailerByUserId(userId);
        SubscriptionTier currentTier = retailer.getSubscriptionTier();

        // Automatically fall back to STARTER if a paid plan has expired
        if (currentTier != SubscriptionTier.STARTER
                && retailer.getSubscriptionExpiresAt() != null
                && Instant.now().isAfter(retailer.getSubscriptionExpiresAt())) {
            currentTier = SubscriptionTier.STARTER;
        }

        Instant monthStart = LocalDate.now().withDayOfMonth(1).atStartOfDay().toInstant(ZoneOffset.UTC);
        long billsThisMonth = billRepository.countByRetailerIdAndCreatedAtAfter(retailer.getId(), monthStart);
        long totalProducts = productRepository.countByRetailerId(retailer.getId());
        long totalWarranties = warrantyRepository.countByRetailerId(retailer.getId());

        Map<String, Object> response = new LinkedHashMap<>();
        response.put("currentTier", currentTier.name());
        response.put("displayName", currentTier.getDisplayName());
        response.put("monthlyPriceLkr", currentTier.getMonthlyPriceLkr());
        response.put("expiresAt", retailer.getSubscriptionExpiresAt());
        response.put("payHereConfigured", isPayHereConfigured());
        response.put("payHereSandbox", payHereSandbox);
        response.put("usage", Map.of(
                "billsThisMonth", billsThisMonth,
                "monthlyBillLimit", currentTier.getMonthlyBillLimit(),
                "totalProducts", totalProducts,
                "productLimit", currentTier.getProductLimit(),
                "totalWarranties", totalWarranties
        ));
        response.put("plans", buildPlanCatalog());
        return response;
    }

    public Map<String, Object> upgradePlan(String userId, SubscriptionTier targetTier) {
        Retailer retailer = retailerService.getRetailerByUserId(userId);

        if (targetTier == SubscriptionTier.STARTER) {
            retailer.setSubscriptionTier(SubscriptionTier.STARTER);
            retailer.setSubscriptionExpiresAt(null);
            retailer.setUpdatedAt(Instant.now());
            retailerRepository.save(retailer);
            auditService.logAction(userId, retailer.getContactEmail(), "SUBSCRIPTION_CHANGED", "Retailer",
                    retailer.getId(), "Switched plan to STARTER (Free)");
            Map<String, Object> result = new LinkedHashMap<>();
            result.put("mode", "ACTIVATED");
            result.put("subscription", getRetailerSubscription(userId));
            return result;
        }

        if (isPayHereConfigured()) {
            String orderId = "WT-SUB-" + UUID.randomUUID().toString().replace("-", "").substring(0, 10).toUpperCase();
            String amountFormatted = String.format(Locale.US, "%.2f", (double) targetTier.getMonthlyPriceLkr());
            String currency = "LKR";
            String hash = generatePayHereHash(payHereMerchantId.trim(), orderId, amountFormatted, currency, payHereMerchantSecret.trim());

            Map<String, String> checkoutFields = new LinkedHashMap<>();
            checkoutFields.put("merchant_id", payHereMerchantId.trim());
            checkoutFields.put("return_url", frontendUrl + "/retailer/subscription?status=success");
            checkoutFields.put("cancel_url", frontendUrl + "/retailer/subscription?status=cancelled");
            checkoutFields.put("notify_url", frontendUrl + "/api/public/payhere/notify");
            checkoutFields.put("order_id", orderId);
            checkoutFields.put("items", "WarranTrack " + targetTier.getDisplayName() + " Monthly Plan");
            checkoutFields.put("currency", currency);
            checkoutFields.put("amount", amountFormatted);
            checkoutFields.put("first_name", retailer.getBusinessName() != null ? retailer.getBusinessName() : "Retailer");
            checkoutFields.put("last_name", "");
            checkoutFields.put("email", retailer.getContactEmail() != null ? retailer.getContactEmail() : "");
            checkoutFields.put("phone", retailer.getContactPhone() != null ? retailer.getContactPhone() : "");
            checkoutFields.put("address", retailer.getAddress() != null ? retailer.getAddress() : "Colombo");
            checkoutFields.put("city", "Colombo");
            checkoutFields.put("country", "Sri Lanka");
            checkoutFields.put("hash", hash);

            String checkoutUrl = payHereSandbox
                    ? "https://sandbox.payhere.lk/pay/checkout"
                    : "https://www.payhere.lk/pay/checkout";

            Map<String, Object> result = new LinkedHashMap<>();
            result.put("mode", "PAYHERE_CHECKOUT");
            result.put("checkoutUrl", checkoutUrl);
            result.put("fields", checkoutFields);
            return result;
        }

        // Sandbox/Demo activation when PayHere merchant keys are not configured yet
        retailer.setSubscriptionTier(targetTier);
        retailer.setSubscriptionExpiresAt(Instant.now().plus(Duration.ofDays(30)));
        retailer.setUpdatedAt(Instant.now());
        retailerRepository.save(retailer);

        auditService.logAction(userId, retailer.getContactEmail(), "SUBSCRIPTION_UPGRADED", "Retailer",
                retailer.getId(), "Activated " + targetTier.name() + " plan (Rs " + targetTier.getMonthlyPriceLkr() + "/mo)");

        Map<String, Object> result = new LinkedHashMap<>();
        result.put("mode", "ACTIVATED");
        result.put("subscription", getRetailerSubscription(userId));
        return result;
    }

    private boolean isPayHereConfigured() {
        return payHereMerchantId != null && !payHereMerchantId.isBlank()
                && payHereMerchantSecret != null && !payHereMerchantSecret.isBlank();
    }

    private String generatePayHereHash(String merchantId, String orderId, String amount, String currency, String secret) {
        try {
            String secretHash = md5Hex(secret).toUpperCase(Locale.ROOT);
            return md5Hex(merchantId + orderId + amount + currency + secretHash).toUpperCase(Locale.ROOT);
        } catch (Exception e) {
            throw new RuntimeException("Failed to generate PayHere signature", e);
        }
    }

    private String md5Hex(String input) throws Exception {
        MessageDigest md = MessageDigest.getInstance("MD5");
        byte[] digest = md.digest(input.getBytes(StandardCharsets.UTF_8));
        return HexFormat.of().formatHex(digest);
    }

    private List<Map<String, Object>> buildPlanCatalog() {
        return List.of(
                Map.of(
                        "tier", SubscriptionTier.STARTER.name(),
                        "name", SubscriptionTier.STARTER.getDisplayName(),
                        "monthlyPriceLkr", SubscriptionTier.STARTER.getMonthlyPriceLkr(),
                        "tagline", "Great for new shops getting started with digital warranties",
                        "monthlyBillLimit", SubscriptionTier.STARTER.getMonthlyBillLimit(),
                        "productLimit", SubscriptionTier.STARTER.getProductLimit(),
                        "features", List.of(
                                "Up to 50 POS bills & warranties / month",
                                "Up to 50 catalog products",
                                "Public QR warranty verification",
                                "1-click WhatsApp receipt sharing"
                        )
                ),
                Map.of(
                        "tier", SubscriptionTier.PRO.name(),
                        "name", SubscriptionTier.PRO.getDisplayName(),
                        "monthlyPriceLkr", SubscriptionTier.PRO.getMonthlyPriceLkr(),
                        "tagline", "Built for growing Sri Lankan electronics & appliance stores",
                        "monthlyBillLimit", SubscriptionTier.PRO.getMonthlyBillLimit(),
                        "productLimit", SubscriptionTier.PRO.getProductLimit(),
                        "recommended", true,
                        "features", List.of(
                                "Unlimited POS bills, invoices & QR warranties",
                                "Unlimited catalog products & stock tracking",
                                "Automated warranty expiry reminders",
                                "Full claims workflow & evidence storage",
                                "AI Assistant & retailer analytics dashboard"
                        )
                ),
                Map.of(
                        "tier", SubscriptionTier.BUSINESS.name(),
                        "name", SubscriptionTier.BUSINESS.getDisplayName(),
                        "monthlyPriceLkr", SubscriptionTier.BUSINESS.getMonthlyPriceLkr(),
                        "tagline", "For multi-branch chains & high-volume service centers",
                        "monthlyBillLimit", SubscriptionTier.BUSINESS.getMonthlyBillLimit(),
                        "productLimit", SubscriptionTier.BUSINESS.getProductLimit(),
                        "features", List.of(
                                "Everything in Pro",
                                "Priority onboarding & dedicated support",
                                "Custom shop branding on receipts & QR pages",
                                "Bulk data exports & audit reporting",
                                "Early access to SMS packs & multi-cashier roles"
                        )
                )
        );
    }
}
