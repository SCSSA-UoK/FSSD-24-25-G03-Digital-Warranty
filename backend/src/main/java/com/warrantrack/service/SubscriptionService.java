package com.warrantrack.service;

import com.warrantrack.exception.BadRequestException;
import com.warrantrack.exception.ResourceNotFoundException;
import com.warrantrack.exception.UnauthorizedException;
import com.warrantrack.model.Retailer;
import com.warrantrack.model.SubscriptionOrder;
import com.warrantrack.model.enums.SubscriptionTier;
import com.warrantrack.repository.BillRepository;
import com.warrantrack.repository.ProductRepository;
import com.warrantrack.repository.RetailerRepository;
import com.warrantrack.repository.SubscriptionOrderRepository;
import com.warrantrack.repository.WarrantyRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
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

    private static final Logger log = LoggerFactory.getLogger(SubscriptionService.class);

    private final RetailerService retailerService;
    private final RetailerRepository retailerRepository;
    private final BillRepository billRepository;
    private final ProductRepository productRepository;
    private final WarrantyRepository warrantyRepository;
    private final SubscriptionOrderRepository subscriptionOrderRepository;
    private final AuditService auditService;

    @Value("${app.payhere.merchant-id:}")
    private String payHereMerchantId;

    @Value("${app.payhere.merchant-secret:}")
    private String payHereMerchantSecret;

    @Value("${app.payhere.sandbox:true}")
    private boolean payHereSandbox;

    @Value("${app.payhere.notify-url:}")
    private String payHereNotifyUrl;

    @Value("${app.frontend-url:http://localhost:5173}")
    private String frontendUrl;

    public SubscriptionService(
            RetailerService retailerService,
            RetailerRepository retailerRepository,
            BillRepository billRepository,
            ProductRepository productRepository,
            WarrantyRepository warrantyRepository,
            SubscriptionOrderRepository subscriptionOrderRepository,
            AuditService auditService) {
        this.retailerService = retailerService;
        this.retailerRepository = retailerRepository;
        this.billRepository = billRepository;
        this.productRepository = productRepository;
        this.warrantyRepository = warrantyRepository;
        this.subscriptionOrderRepository = subscriptionOrderRepository;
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
            double amountLkr = targetTier.getMonthlyPriceLkr();
            String amountFormatted = String.format(Locale.US, "%.2f", amountLkr);
            String currency = "LKR";
            String hash = generatePayHereHash(payHereMerchantId.trim(), orderId, amountFormatted, currency, payHereMerchantSecret.trim());

            Instant now = Instant.now();
            SubscriptionOrder order = new SubscriptionOrder();
            order.setOrderId(orderId);
            order.setRetailerId(retailer.getId());
            order.setUserId(userId);
            order.setTargetTier(targetTier);
            order.setAmountLkr(amountLkr);
            order.setCurrency(currency);
            order.setStatus("PENDING");
            order.setCreatedAt(now);
            order.setUpdatedAt(now);
            subscriptionOrderRepository.save(order);

            Map<String, String> checkoutFields = new LinkedHashMap<>();
            checkoutFields.put("merchant_id", payHereMerchantId.trim());
            checkoutFields.put("return_url", frontendUrl + "/retailer/subscription?status=success");
            checkoutFields.put("cancel_url", frontendUrl + "/retailer/subscription?status=cancelled");
            checkoutFields.put("notify_url", resolveNotifyUrl());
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

    public void handlePayHereNotification(
            String merchantId,
            String orderId,
            String payHereAmount,
            String payHereCurrency,
            String statusCode,
            String md5sig,
            String paymentId,
            String method,
            String statusMessage) {
        if (!isPayHereConfigured()) {
            throw new BadRequestException("PayHere is not configured");
        }
        if (merchantId == null || orderId == null || payHereAmount == null
                || payHereCurrency == null || statusCode == null || md5sig == null) {
            throw new BadRequestException("Missing required PayHere IPN fields");
        }

        String configuredMerchantId = payHereMerchantId.trim();
        if (!configuredMerchantId.equals(merchantId.trim())) {
            log.warn("Rejected PayHere IPN for order {} due to merchant_id mismatch", orderId);
            throw new UnauthorizedException("Invalid PayHere merchant ID");
        }

        String expectedSig = generatePayHereIpnSignature(
                merchantId.trim(),
                orderId.trim(),
                payHereAmount.trim(),
                payHereCurrency.trim(),
                statusCode.trim(),
                payHereMerchantSecret.trim());
        String receivedSig = md5sig.trim().toUpperCase(Locale.ROOT);
        if (!MessageDigest.isEqual(
                expectedSig.getBytes(StandardCharsets.UTF_8),
                receivedSig.getBytes(StandardCharsets.UTF_8))) {
            log.warn("Rejected PayHere IPN for order {} due to invalid md5sig", orderId);
            throw new UnauthorizedException("Invalid PayHere signature");
        }

        SubscriptionOrder order = subscriptionOrderRepository.findByOrderId(orderId.trim())
                .orElseThrow(() -> new ResourceNotFoundException("Subscription order not found: " + orderId));

        if (!"LKR".equalsIgnoreCase(payHereCurrency.trim())) {
            throw new BadRequestException("Unexpected PayHere currency: " + payHereCurrency);
        }

        double paidAmount;
        try {
            paidAmount = Double.parseDouble(payHereAmount.trim());
        } catch (NumberFormatException ex) {
            throw new BadRequestException("Invalid PayHere amount format");
        }
        if (Math.abs(paidAmount - order.getAmountLkr()) > 0.01) {
            log.warn("Rejected PayHere IPN for order {}: expected {} LKR, got {}", orderId, order.getAmountLkr(), paidAmount);
            throw new BadRequestException("PayHere amount does not match subscription order");
        }

        String normalizedStatus = statusCode.trim();
        // Idempotent handling: ignore duplicate success callbacks for already-paid orders
        if ("PAID".equals(order.getStatus()) && "2".equals(normalizedStatus)) {
            log.info("Ignoring duplicate PayHere PAID notification for order {}", orderId);
            return;
        }

        Instant now = Instant.now();
        order.setPayHerePaymentId(paymentId);
        order.setPayHereMethod(method);
        order.setStatusMessage(statusMessage);
        order.setUpdatedAt(now);

        switch (normalizedStatus) {
            case "2" -> {
                order.setStatus("PAID");
                subscriptionOrderRepository.save(order);

                Retailer retailer = retailerRepository.findById(order.getRetailerId())
                        .orElseThrow(() -> new ResourceNotFoundException("Retailer not found for order: " + orderId));
                retailer.setSubscriptionTier(order.getTargetTier());
                retailer.setSubscriptionExpiresAt(now.plus(Duration.ofDays(30)));
                retailer.setUpdatedAt(now);
                retailerRepository.save(retailer);

                auditService.logAction(
                        order.getUserId(),
                        retailer.getContactEmail(),
                        "SUBSCRIPTION_PAYMENT_COMPLETED",
                        "Retailer",
                        retailer.getId(),
                        "PayHere payment " + (paymentId != null ? paymentId : orderId)
                                + " confirmed (" + order.getTargetTier().name() + ", Rs "
                                + String.format(Locale.US, "%.2f", order.getAmountLkr()) + ")");
            }
            case "-1" -> {
                order.setStatus("CANCELLED");
                subscriptionOrderRepository.save(order);
            }
            case "-2" -> {
                order.setStatus("FAILED");
                subscriptionOrderRepository.save(order);
            }
            case "-3" -> {
                order.setStatus("CHARGEDBACK");
                subscriptionOrderRepository.save(order);

                retailerRepository.findById(order.getRetailerId()).ifPresent(retailer -> {
                    retailer.setSubscriptionTier(SubscriptionTier.STARTER);
                    retailer.setSubscriptionExpiresAt(null);
                    retailer.setUpdatedAt(now);
                    retailerRepository.save(retailer);
                    auditService.logAction(
                            order.getUserId(),
                            retailer.getContactEmail(),
                            "SUBSCRIPTION_CHARGEDBACK",
                            "Retailer",
                            retailer.getId(),
                            "PayHere chargeback on order " + orderId + "; reverted plan to STARTER");
                });
            }
            default -> {
                // Status "0" (pending) or other intermediate states
                order.setStatus("PENDING");
                subscriptionOrderRepository.save(order);
            }
        }
    }

    private String resolveNotifyUrl() {
        if (payHereNotifyUrl != null && !payHereNotifyUrl.isBlank()) {
            return payHereNotifyUrl.trim();
        }
        return frontendUrl + "/api/public/payhere/notify";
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

    String generatePayHereIpnSignature(
            String merchantId, String orderId, String amount, String currency, String statusCode, String secret) {
        try {
            String secretHash = md5Hex(secret).toUpperCase(Locale.ROOT);
            return md5Hex(merchantId + orderId + amount + currency + statusCode + secretHash).toUpperCase(Locale.ROOT);
        } catch (Exception e) {
            throw new RuntimeException("Failed to verify PayHere IPN signature", e);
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
