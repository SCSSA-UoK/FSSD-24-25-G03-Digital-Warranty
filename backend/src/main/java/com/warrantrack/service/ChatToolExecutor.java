package com.warrantrack.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.warrantrack.dto.admin.CustomerStatusUpdateRequest;
import com.warrantrack.dto.billing.BillItemRequest;
import com.warrantrack.dto.billing.BillRequest;
import com.warrantrack.dto.chat.UiActionDto;
import com.warrantrack.dto.claim.AdditionalInfoPromptRequest;
import com.warrantrack.dto.claim.AdditionalInfoReplyRequest;
import com.warrantrack.dto.claim.ClaimCancelRequest;
import com.warrantrack.dto.claim.ClaimDecisionRequest;
import com.warrantrack.dto.claim.ClaimFeedbackRequest;
import com.warrantrack.dto.claim.ClaimSubmissionRequest;
import com.warrantrack.dto.claim.CompleteClaimRequest;
import com.warrantrack.dto.claim.ServiceProgressRequest;
import com.warrantrack.dto.product.ProductRequest;
import com.warrantrack.dto.retailer.RetailerStatusUpdateRequest;
import com.warrantrack.model.enums.AccountStatus;
import com.warrantrack.model.enums.ApprovalStatus;
import com.warrantrack.model.enums.ClaimStatus;
import com.warrantrack.model.enums.PaymentMethod;
import com.warrantrack.model.enums.ResolutionType;
import com.warrantrack.model.enums.WarrantyUnit;
import com.warrantrack.security.UserPrincipal;
import jakarta.validation.ConstraintViolation;
import jakarta.validation.Validator;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

/**
 * Defines Groq-compatible function schemas and executes real WarranTrack service
 * actions on behalf of the authenticated user (or public guest) with strict RBAC checks.
 */
@Component
public class ChatToolExecutor {

    private final WarrantyService warrantyService;
    private final ClaimService claimService;
    private final ProductService productService;
    private final AdminService adminService;
    private final AnalyticsService analyticsService;
    private final NotificationService notificationService;
    private final CustomerLinkingService linkingService;
    private final BillingService billingService;
    private final AuditService auditService;
    private final ObjectMapper objectMapper;

    @Autowired(required = false)
    private Validator validator;

    public ChatToolExecutor(
            WarrantyService warrantyService,
            ClaimService claimService,
            ProductService productService,
            AdminService adminService,
            AnalyticsService analyticsService,
            NotificationService notificationService,
            CustomerLinkingService linkingService,
            BillingService billingService,
            AuditService auditService,
            ObjectMapper objectMapper) {
        this.warrantyService = warrantyService;
        this.claimService = claimService;
        this.productService = productService;
        this.adminService = adminService;
        this.analyticsService = analyticsService;
        this.notificationService = notificationService;
        this.linkingService = linkingService;
        this.billingService = billingService;
        this.auditService = auditService;
        this.objectMapper = objectMapper;
    }

    public record ToolExecutionResult(String jsonResult, String actionLabel, UiActionDto uiAction) {}

    private static final Map<String, String> GUEST_PAGES = Map.of(
            "home", "/",
            "login", "/login",
            "register_customer", "/register",
            "register_retailer", "/register/retailer"
    );

    private static final Map<String, String> CUSTOMER_PAGES = Map.of(
            "dashboard", "/customer",
            "warranties", "/customer/warranties",
            "claim_purchase", "/customer/claim-purchase",
            "submit_claim", "/customer/submit-claim",
            "claims", "/customer/claims",
            "profile", "/customer/profile",
            "notifications", "/notifications"
    );

    private static final Map<String, String> RETAILER_PAGES = Map.of(
            "dashboard", "/retailer",
            "pos_billing", "/retailer/pos",
            "bills", "/retailer/bills",
            "products", "/retailer/products",
            "purchases", "/retailer/purchases",
            "claims", "/retailer/claims",
            "profile", "/retailer/profile",
            "notifications", "/notifications"
    );

    private static final Map<String, String> ADMIN_PAGES = Map.of(
            "dashboard", "/admin",
            "retailer_applications", "/admin/retailers",
            "customers", "/admin/customers",
            "platform_claims", "/admin/claims",
            "audit_logs", "/admin/audit-logs",
            "notifications", "/notifications"
    );

    public List<Map<String, Object>> getToolsForRole(String role) {
        List<Map<String, Object>> tools = new ArrayList<>();
        String effectiveRole = role != null ? role : "GUEST";

        // Public & UI tools available to everyone (role-scoped)
        tools.add(tool(
                "verify_warranty_qr",
                "Verify a warranty's authenticity, coverage dates, and product/merchant info using its QR token.",
                Map.of("qrToken", prop("string", "The unique QR token string from the warranty card or URL")),
                List.of("qrToken")
        ));

        List<String> allowedPages = new ArrayList<>(allowedPagesForRole(effectiveRole).keySet());
        tools.add(tool(
                "navigate_to_page",
                "Navigate the user's browser to a specific WarranTrack page allowed for their role (" + effectiveRole + ").",
                Map.of("page", propEnum("Target page key", allowedPages)),
                List.of("page")
        ));

        tools.add(tool(
                "set_theme",
                "Change the app's color theme (light, dark, system, or toggle).",
                Map.of("mode", propEnum("Theme mode", List.of("light", "dark", "system", "toggle"))),
                List.of("mode")
        ));

        if (effectiveRole.equals("GUEST")) {
            return tools;
        }

        // Common authenticated tools
        tools.add(tool(
                "get_notifications",
                "Fetch the current user's recent notifications and unread count.",
                Map.of(),
                List.of()
        ));
        tools.add(tool(
                "mark_all_notifications_read",
                "Mark all notifications as read for the current user.",
                Map.of(),
                List.of()
        ));

        switch (role) {
            case "CUSTOMER" -> {
                tools.add(tool(
                        "get_my_warranties",
                        "List the customer's digital warranties including warranty IDs, product details, expiry dates, and status.",
                        Map.of(),
                        List.of()
                ));
                tools.add(tool(
                        "get_my_claims",
                        "List all warranty claims submitted by the customer and their current FSM status.",
                        Map.of(),
                        List.of()
                ));
                tools.add(tool(
                        "submit_warranty_claim",
                        "Submit a new warranty defect claim on an active warranty. Always look up warranties first if warrantyId is not known.",
                        Map.of(
                                "warrantyId", prop("string", "The ID of the active warranty"),
                                "issueDescription", prop("string", "Detailed description of the product defect or issue")
                        ),
                        List.of("warrantyId", "issueDescription")
                ));
                tools.add(tool(
                        "cancel_warranty_claim",
                        "Cancel a pending warranty claim (valid when status is SUBMITTED or UNDER_REVIEW). Set confirmed=true only after the user confirms.",
                        Map.of(
                                "claimId", prop("string", "The ID of the claim to cancel"),
                                "reason", prop("string", "Reason for cancelling the claim"),
                                "confirmed", prop("boolean", "Must be true only after the user explicitly confirms cancellation")
                        ),
                        List.of("claimId", "reason")
                ));
                tools.add(tool(
                        "submit_claim_feedback",
                        "Rate and leave feedback for a COMPLETED warranty claim.",
                        Map.of(
                                "claimId", prop("string", "The ID of the completed claim"),
                                "rating", prop("integer", "Rating from 1 to 5 stars"),
                                "feedback", prop("string", "Optional written feedback about the service")
                        ),
                        List.of("claimId", "rating")
                ));
                tools.add(tool(
                        "get_pending_purchases",
                        "Check for unlinked store purchases matching the customer's email that can be claimed.",
                        Map.of(),
                        List.of()
                ));
                tools.add(tool(
                        "claim_pending_purchase",
                        "Link and claim a pending purchase to add its warranty to the customer's wallet.",
                        Map.of("purchaseId", prop("string", "The ID of the pending purchase")),
                        List.of("purchaseId")
                ));
                tools.add(tool(
                        "reply_additional_info",
                        "Reply to a retailer's request for additional information on a claim (ADDITIONAL_INFO_REQUIRED -> UNDER_REVIEW).",
                        Map.of(
                                "claimId", prop("string", "The ID of the claim"),
                                "response", prop("string", "Your detailed reply or clarification for the retailer")
                        ),
                        List.of("claimId", "response")
                ));
            }
            case "RETAILER" -> {
                tools.add(tool(
                        "get_retailer_analytics",
                        "Get the retailer's dashboard analytics (total products, sales, warranties, and claims summary).",
                        Map.of(),
                        List.of()
                ));
                tools.add(tool(
                        "get_my_products",
                        "List the retailer's product catalog, prices, stock quantities, and active status.",
                        Map.of("activeOnly", prop("boolean", "Optional filter to return only active products")),
                        List.of()
                ));
                tools.add(tool(
                        "create_product",
                        "Create a new product in the retailer's catalog.",
                        Map.of(
                                "name", prop("string", "Product name"),
                                "brand", prop("string", "Brand name"),
                                "model", prop("string", "Model number or name"),
                                "category", prop("string", "Product category, e.g. Electronics, Appliances"),
                                "price", prop("number", "Selling price"),
                                "stockQuantity", prop("integer", "Initial stock quantity"),
                                "hasWarranty", prop("boolean", "Whether this product includes a warranty"),
                                "warrantyDuration", prop("integer", "Warranty duration number (e.g. 12)"),
                                "warrantyUnit", propEnum("Warranty duration unit", List.of("DAYS", "MONTHS", "YEARS")),
                                "description", prop("string", "Optional product description")
                        ),
                        List.of("name", "brand", "model", "category", "price", "stockQuantity")
                ));
                tools.add(tool(
                        "set_product_active_status",
                        "Activate or deactivate a product in the retailer's catalog.",
                        Map.of(
                                "productId", prop("string", "The ID of the product"),
                                "active", prop("boolean", "true to activate, false to deactivate")
                        ),
                        List.of("productId", "active")
                ));
                tools.add(tool(
                        "get_retailer_claims",
                        "List warranty claims submitted to this retailer, optionally filtered by status.",
                        Map.of("status", propEnum("Optional claim status filter",
                                List.of("SUBMITTED", "UNDER_REVIEW", "ADDITIONAL_INFO_REQUIRED", "APPROVED", "REJECTED", "IN_PROGRESS", "COMPLETED", "CANCELLED"))),
                        List.of()
                ));
                tools.add(tool(
                        "start_claim_review",
                        "Move a SUBMITTED claim into UNDER_REVIEW status.",
                        Map.of("claimId", prop("string", "The ID of the claim")),
                        List.of("claimId")
                ));
                tools.add(tool(
                        "decide_claim",
                        "Approve (for REPAIR or REPLACEMENT) or Reject a claim currently in UNDER_REVIEW. Set confirmed=true before rejecting.",
                        Map.of(
                                "claimId", prop("string", "The ID of the claim"),
                                "approved", prop("boolean", "true to approve, false to reject"),
                                "resolutionType", propEnum("Required if approved: REPAIR or REPLACEMENT", List.of("REPAIR", "REPLACEMENT")),
                                "reason", prop("string", "Reason or notes for the decision"),
                                "confirmed", prop("boolean", "Must be true when rejecting after user confirms")
                        ),
                        List.of("claimId", "approved")
                ));
                tools.add(tool(
                        "complete_claim",
                        "Finalize an APPROVED or IN_PROGRESS claim as COMPLETED with resolution notes.",
                        Map.of(
                                "claimId", prop("string", "The ID of the claim"),
                                "resolutionNotes", prop("string", "Final service/resolution summary notes")
                        ),
                        List.of("claimId", "resolutionNotes")
                ));
                tools.add(tool(
                        "request_additional_info",
                        "Request additional information or evidence from the customer on a claim in UNDER_REVIEW.",
                        Map.of(
                                "claimId", prop("string", "The ID of the claim"),
                                "reason", prop("string", "What additional details or evidence are needed from the customer")
                        ),
                        List.of("claimId", "reason")
                ));
                tools.add(tool(
                        "update_service_progress",
                        "Add a service progress update to an APPROVED or IN_PROGRESS claim.",
                        Map.of(
                                "claimId", prop("string", "The ID of the claim"),
                                "note", prop("string", "Service progress update note")
                        ),
                        List.of("claimId", "note")
                ));
                tools.add(tool(
                        "list_bills",
                        "List recent POS invoices and bills generated by this retailer.",
                        Map.of(),
                        List.of()
                ));
                tools.add(tool(
                        "create_pos_bill",
                        "Create a POS invoice and issue digital warranty for a catalog product. Look up productId via get_my_products first.",
                        Map.of(
                                "productId", prop("string", "The ID of the catalog product being sold"),
                                "quantity", prop("integer", "Quantity sold (default 1)"),
                                "customerName", prop("string", "Customer full name"),
                                "customerEmail", prop("string", "Customer email address (used to link digital warranty)"),
                                "customerPhone", prop("string", "Optional customer phone number"),
                                "serialNumber", prop("string", "Optional product serial number"),
                                "paymentMethod", propEnum("Payment method", List.of("CASH", "CARD", "LANKA_QR", "BANK_TRANSFER", "OTHER")),
                                "discountAmount", prop("number", "Optional discount amount")
                        ),
                        List.of("productId", "customerName", "customerEmail")
                ));
            }
            case "ADMIN" -> {
                tools.add(tool(
                        "get_platform_analytics",
                        "Get platform-wide analytics across merchants, customers, warranties, and claims.",
                        Map.of(),
                        List.of()
                ));
                tools.add(tool(
                        "list_retailer_applications",
                        "List retailer accounts/applications, optionally filtered by approval status.",
                        Map.of("status", propEnum("Optional approval status filter",
                                List.of("PENDING", "APPROVED", "REJECTED", "SUSPENDED"))),
                        List.of()
                ));
                tools.add(tool(
                        "update_retailer_status",
                        "Approve, reject, or suspend a retailer account. Set confirmed=true when rejecting or suspending after user confirmation.",
                        Map.of(
                                "retailerId", prop("string", "The ID of the retailer"),
                                "status", propEnum("Target approval status", List.of("APPROVED", "REJECTED", "SUSPENDED")),
                                "reason", prop("string", "Reason for rejection or suspension (or approval note)"),
                                "confirmed", prop("boolean", "Must be true when rejecting or suspending after user confirms")
                        ),
                        List.of("retailerId", "status")
                ));
                tools.add(tool(
                        "list_customers",
                        "Search or list customer accounts on the platform.",
                        Map.of("search", prop("string", "Optional name or email search query")),
                        List.of()
                ));
                tools.add(tool(
                        "update_customer_status",
                        "Activate or suspend a customer account. Set confirmed=true when suspending after user confirmation.",
                        Map.of(
                                "customerId", prop("string", "The ID of the customer"),
                                "status", propEnum("Target account status", List.of("ACTIVE", "SUSPENDED")),
                                "reason", prop("string", "Optional reason for the status change"),
                                "confirmed", prop("boolean", "Must be true when suspending after user confirms")
                        ),
                        List.of("customerId", "status")
                ));
                tools.add(tool(
                        "remove_customer",
                        "Permanently remove a customer account from the registered customers list (preserves historical warranty/claim records). Requires confirmed=true after user confirmation.",
                        Map.of(
                                "customerId", prop("string", "The ID of the customer to remove"),
                                "confirmed", prop("boolean", "Must be true only after the user explicitly confirms removal")
                        ),
                        List.of("customerId")
                ));
                tools.add(tool(
                        "list_platform_claims",
                        "List warranty claims across the entire platform, optionally filtered by status.",
                        Map.of("status", propEnum("Optional claim status filter",
                                List.of("SUBMITTED", "UNDER_REVIEW", "ADDITIONAL_INFO_REQUIRED", "APPROVED", "REJECTED", "IN_PROGRESS", "COMPLETED", "CANCELLED"))),
                        List.of()
                ));
                tools.add(tool(
                        "get_audit_logs",
                        "View recent administrative audit logs, optionally filtered by search term or action.",
                        Map.of(
                                "search", prop("string", "Optional search query"),
                                "action", prop("string", "Optional action type filter")
                        ),
                        List.of()
                ));
            }
        }

        return tools;
    }

    public ToolExecutionResult executeTool(String toolName, JsonNode args, UserPrincipal principal) {
        String role = principal != null ? principal.getRole() : "GUEST";
        try {
            return switch (toolName) {
                case "verify_warranty_qr" -> {
                    String qrToken = reqStr(args, "qrToken");
                    yield ok(warrantyService.verifyPublicWarranty(qrToken), "Verified warranty QR: " + qrToken);
                }
                case "navigate_to_page" -> {
                    String pageKey = reqStr(args, "page");
                    Map<String, String> allowed = allowedPagesForRole(role);
                    String route = allowed.get(pageKey);
                    if (route == null) {
                        throw new SecurityException("Page '" + pageKey + "' is not accessible for your role (" + role + ").");
                    }
                    yield ok(
                            Map.of("navigated", true, "page", pageKey, "route", route),
                            "Opened " + pageKey.replace('_', ' '),
                            new UiActionDto("NAVIGATE", route, "Opened " + pageKey.replace('_', ' '))
                    );
                }
                case "set_theme" -> {
                    String mode = reqStr(args, "mode").toLowerCase();
                    if (!List.of("light", "dark", "system", "toggle").contains(mode)) {
                        throw new IllegalArgumentException("Invalid theme mode: " + mode);
                    }
                    yield ok(
                            Map.of("themeUpdated", true, "mode", mode),
                            "Switched theme (" + mode + ")",
                            new UiActionDto("THEME", mode, "Switched theme (" + mode + ")")
                    );
                }
                case "get_notifications" -> {
                    requireAuth(principal);
                    var page = notificationService.getUserNotifications(principal.getId(), PageRequest.of(0, 15));
                    long unread = notificationService.getUnreadCount(principal.getId());
                    yield ok(Map.of("unreadCount", unread, "notifications", page.getContent()), "Checked notifications");
                }
                case "mark_all_notifications_read" -> {
                    requireAuth(principal);
                    notificationService.markAllAsRead(principal.getId());
                    yield ok(
                            Map.of("status", "success", "message", "All notifications marked as read"),
                            "Marked all notifications read",
                            new UiActionDto("REFRESH_NOTIFICATIONS", null, "Synced notification badge")
                    );
                }

                // CUSTOMER TOOLS
                case "get_my_warranties" -> {
                    requireRole(role, "CUSTOMER");
                    var result = warrantyService.getCustomerWarranties(principal.getId(), PageRequest.of(0, 20));
                    yield ok(result, "Fetched your digital warranties");
                }
                case "get_my_claims" -> {
                    requireRole(role, "CUSTOMER");
                    var result = claimService.getCustomerClaims(principal.getId(), PageRequest.of(0, 20));
                    yield ok(result, "Fetched your warranty claims");
                }
                case "submit_warranty_claim" -> {
                    requireRole(role, "CUSTOMER");
                    ClaimSubmissionRequest req = new ClaimSubmissionRequest();
                    req.setWarrantyId(reqStr(args, "warrantyId"));
                    req.setIssueDescription(reqStr(args, "issueDescription"));
                    var result = claimService.submitClaim(principal.getId(), req);
                    yield okRefresh(result, "Submitted warranty claim");
                }
                case "cancel_warranty_claim" -> {
                    requireRole(role, "CUSTOMER");
                    String claimId = reqStr(args, "claimId");
                    String reason = reqStr(args, "reason");
                    if (!isConfirmed(args)) {
                        yield requireConfirmation("Cancel warranty claim (" + reason + ")");
                    }
                    ClaimCancelRequest req = new ClaimCancelRequest();
                    req.setReason(reason);
                    var result = claimService.cancelClaim(principal.getId(), claimId, req);
                    yield okRefresh(result, "Cancelled warranty claim");
                }
                case "submit_claim_feedback" -> {
                    requireRole(role, "CUSTOMER");
                    ClaimFeedbackRequest req = new ClaimFeedbackRequest();
                    req.setRating(args.get("rating").asInt());
                    req.setFeedback(optStr(args, "feedback"));
                    validateDto(req);
                    var result = claimService.submitFeedback(principal.getId(), reqStr(args, "claimId"), req);
                    yield okRefresh(result, "Submitted claim feedback");
                }
                case "get_pending_purchases" -> {
                    requireRole(role, "CUSTOMER");
                    var result = linkingService.getPendingPurchases(principal.getId());
                    yield ok(result, "Checked pending purchases");
                }
                case "claim_pending_purchase" -> {
                    requireRole(role, "CUSTOMER");
                    var result = linkingService.claimPurchase(principal.getId(), reqStr(args, "purchaseId"));
                    yield okRefresh(result, "Claimed pending purchase");
                }
                case "reply_additional_info" -> {
                    requireRole(role, "CUSTOMER");
                    AdditionalInfoReplyRequest req = new AdditionalInfoReplyRequest();
                    req.setResponse(reqStr(args, "response"));
                    var result = claimService.replyAdditionalInfo(principal.getId(), reqStr(args, "claimId"), req);
                    yield okRefresh(result, "Submitted additional claim info");
                }

                // RETAILER TOOLS
                case "get_retailer_analytics" -> {
                    requireRole(role, "RETAILER");
                    var result = analyticsService.getRetailerAnalytics(principal.getId());
                    yield ok(result, "Fetched retailer analytics");
                }
                case "get_my_products" -> {
                    requireRole(role, "RETAILER");
                    Boolean activeOnly = args.hasNonNull("activeOnly") ? args.get("activeOnly").asBoolean() : null;
                    var result = productService.getRetailerProducts(principal.getId(), activeOnly, PageRequest.of(0, 30));
                    yield ok(result, "Listed retailer products");
                }
                case "create_product" -> {
                    requireRole(role, "RETAILER");
                    ProductRequest req = new ProductRequest();
                    req.setName(reqStr(args, "name"));
                    req.setBrand(reqStr(args, "brand"));
                    req.setModel(reqStr(args, "model"));
                    req.setCategory(reqStr(args, "category"));
                    req.setPrice(args.hasNonNull("price") ? args.get("price").asDouble() : 0.0);
                    req.setStockQuantity(args.hasNonNull("stockQuantity") ? args.get("stockQuantity").asInt() : 0);
                    boolean hasWarranty = !args.hasNonNull("hasWarranty") || args.get("hasWarranty").asBoolean();
                    req.setHasWarranty(hasWarranty);
                    if (hasWarranty) {
                        req.setWarrantyDuration(args.hasNonNull("warrantyDuration") ? args.get("warrantyDuration").asInt() : 12);
                        String unitStr = optStr(args, "warrantyUnit");
                        req.setWarrantyUnit(unitStr != null ? WarrantyUnit.valueOf(unitStr) : WarrantyUnit.MONTHS);
                    }
                    req.setDescription(optStr(args, "description"));
                    validateDto(req);
                    var result = productService.createProduct(principal.getId(), req);
                    yield okRefresh(result, "Created product: " + req.getName());
                }
                case "set_product_active_status" -> {
                    requireRole(role, "RETAILER");
                    String productId = reqStr(args, "productId");
                    boolean active = args.get("active").asBoolean();
                    var result = active
                            ? productService.activateProduct(principal.getId(), productId)
                            : productService.deactivateProduct(principal.getId(), productId);
                    yield okRefresh(result, (active ? "Activated" : "Deactivated") + " product");
                }
                case "get_retailer_claims" -> {
                    requireRole(role, "RETAILER");
                    String statusStr = optStr(args, "status");
                    ClaimStatus status = statusStr != null ? ClaimStatus.valueOf(statusStr) : null;
                    var result = claimService.getRetailerClaims(principal.getId(), status, PageRequest.of(0, 20));
                    yield ok(result, "Fetched retailer claims");
                }
                case "start_claim_review" -> {
                    requireRole(role, "RETAILER");
                    var result = claimService.startReview(principal.getId(), reqStr(args, "claimId"));
                    yield okRefresh(result, "Started claim review");
                }
                case "decide_claim" -> {
                    requireRole(role, "RETAILER");
                    String claimId = reqStr(args, "claimId");
                    boolean approved = args.get("approved").asBoolean();
                    if (!approved && !isConfirmed(args)) {
                        yield requireConfirmation("Reject warranty claim");
                    }
                    ClaimDecisionRequest req = new ClaimDecisionRequest();
                    req.setApproved(approved);
                    String resType = optStr(args, "resolutionType");
                    if (approved) {
                        req.setResolutionType(resType != null ? ResolutionType.valueOf(resType) : ResolutionType.REPAIR);
                    }
                    req.setReason(optStr(args, "reason"));
                    var result = claimService.makeDecision(principal.getId(), claimId, req);
                    yield okRefresh(result, (approved ? "Approved" : "Rejected") + " warranty claim");
                }
                case "complete_claim" -> {
                    requireRole(role, "RETAILER");
                    CompleteClaimRequest req = new CompleteClaimRequest();
                    req.setResolutionNotes(reqStr(args, "resolutionNotes"));
                    var result = claimService.completeClaim(principal.getId(), reqStr(args, "claimId"), req);
                    yield okRefresh(result, "Completed warranty claim");
                }
                case "request_additional_info" -> {
                    requireRole(role, "RETAILER");
                    AdditionalInfoPromptRequest req = new AdditionalInfoPromptRequest();
                    req.setReason(reqStr(args, "reason"));
                    var result = claimService.requestAdditionalInfo(principal.getId(), reqStr(args, "claimId"), req);
                    yield okRefresh(result, "Requested additional claim info");
                }
                case "update_service_progress" -> {
                    requireRole(role, "RETAILER");
                    ServiceProgressRequest req = new ServiceProgressRequest();
                    req.setNote(reqStr(args, "note"));
                    var result = claimService.updateServiceProgress(principal.getId(), reqStr(args, "claimId"), req);
                    yield okRefresh(result, "Updated claim service progress");
                }
                case "list_bills" -> {
                    requireRole(role, "RETAILER");
                    yield ok(billingService.getRetailerBills(principal.getId(), PageRequest.of(0, 20)), "Listed retailer bills");
                }
                case "create_pos_bill" -> {
                    requireRole(role, "RETAILER");
                    String productId = reqStr(args, "productId");
                    var product = productService.getProductById(principal.getId(), productId);

                    BillItemRequest item = new BillItemRequest();
                    item.setProductId(product.getId());
                    item.setProductName(product.getName());
                    item.setBrand(product.getBrand());
                    item.setCategory(product.getCategory());
                    item.setQuantity(args.hasNonNull("quantity") ? Math.max(1, args.get("quantity").asInt()) : 1);
                    item.setUnitPrice(product.getPrice() != null ? product.getPrice() : 0.0);
                    item.setSerialNumber(optStr(args, "serialNumber"));
                    item.setHasWarranty(product.isHasWarranty());
                    item.setWarrantyDuration(product.getWarrantyDuration());
                    item.setWarrantyUnit(product.getWarrantyUnit());
                    item.setWarrantyTerms(product.getWarrantyTerms());

                    BillRequest billReq = new BillRequest();
                    billReq.setCustomerName(reqStr(args, "customerName"));
                    billReq.setCustomerEmail(reqStr(args, "customerEmail"));
                    billReq.setCustomerPhone(optStr(args, "customerPhone"));
                    billReq.setItems(List.of(item));
                    billReq.setDiscountAmount(args.hasNonNull("discountAmount") ? args.get("discountAmount").asDouble() : 0.0);
                    String pmStr = optStr(args, "paymentMethod");
                    billReq.setPaymentMethod(pmStr != null ? PaymentMethod.valueOf(pmStr) : PaymentMethod.CASH);
                    validateDto(billReq);

                    var result = billingService.createBill(principal.getId(), billReq);
                    yield okRefresh(result, "Generated POS bill for " + billReq.getCustomerName());
                }

                // ADMIN TOOLS
                case "get_platform_analytics" -> {
                    requireRole(role, "ADMIN");
                    yield ok(adminService.getPlatformAnalytics(), "Fetched platform analytics");
                }
                case "list_retailer_applications" -> {
                    requireRole(role, "ADMIN");
                    String statusStr = optStr(args, "status");
                    ApprovalStatus status = statusStr != null ? ApprovalStatus.valueOf(statusStr) : null;
                    yield ok(adminService.getRetailers(status, PageRequest.of(0, 20)), "Listed retailer applications");
                }
                case "update_retailer_status" -> {
                    requireRole(role, "ADMIN");
                    String retailerId = reqStr(args, "retailerId");
                    ApprovalStatus targetStatus = ApprovalStatus.valueOf(reqStr(args, "status"));
                    if ((targetStatus == ApprovalStatus.REJECTED || targetStatus == ApprovalStatus.SUSPENDED) && !isConfirmed(args)) {
                        yield requireConfirmation("Set retailer status to " + targetStatus);
                    }
                    RetailerStatusUpdateRequest req = new RetailerStatusUpdateRequest();
                    req.setStatus(targetStatus);
                    req.setReason(optStr(args, "reason"));
                    var result = adminService.updateRetailerStatus(
                            retailerId, req, principal.getId(), principal.getEmail());
                    yield okRefresh(result, "Updated retailer status to " + req.getStatus());
                }
                case "list_customers" -> {
                    requireRole(role, "ADMIN");
                    String search = optStr(args, "search");
                    yield ok(adminService.getCustomers(null, search, PageRequest.of(0, 20)), "Listed customers");
                }
                case "update_customer_status" -> {
                    requireRole(role, "ADMIN");
                    String customerId = reqStr(args, "customerId");
                    AccountStatus targetStatus = AccountStatus.valueOf(reqStr(args, "status"));
                    if (targetStatus == AccountStatus.SUSPENDED && !isConfirmed(args)) {
                        yield requireConfirmation("Suspend customer account");
                    }
                    CustomerStatusUpdateRequest req = new CustomerStatusUpdateRequest();
                    req.setStatus(targetStatus);
                    req.setReason(optStr(args, "reason"));
                    var result = adminService.updateCustomerStatus(
                            customerId, req, principal.getId(), principal.getEmail());
                    yield okRefresh(result, "Updated customer status to " + req.getStatus());
                }
                case "remove_customer" -> {
                    requireRole(role, "ADMIN");
                    String customerId = reqStr(args, "customerId");
                    if (!isConfirmed(args)) {
                        yield requireConfirmation("Permanently remove customer account");
                    }
                    adminService.deleteCustomer(customerId, principal.getId(), principal.getEmail());
                    yield okRefresh(
                            Map.of("removed", true, "customerId", customerId),
                            "Removed customer account"
                    );
                }
                case "list_platform_claims" -> {
                    requireRole(role, "ADMIN");
                    String statusStr = optStr(args, "status");
                    ClaimStatus status = statusStr != null ? ClaimStatus.valueOf(statusStr) : null;
                    yield ok(claimService.getAllClaimsForAdmin(status, PageRequest.of(0, 20)), "Listed platform claims");
                }
                case "get_audit_logs" -> {
                    requireRole(role, "ADMIN");
                    String search = optStr(args, "search");
                    String action = optStr(args, "action");
                    yield ok(auditService.getAuditLogs(search, action, null, PageRequest.of(0, 20)), "Fetched audit logs");
                }
                default -> new ToolExecutionResult(
                        objectMapper.writeValueAsString(Map.of("error", "Unknown tool: " + toolName)),
                        null,
                        null
                );
            };
        } catch (Exception e) {
            try {
                return new ToolExecutionResult(
                        objectMapper.writeValueAsString(Map.of("error", e.getMessage() != null ? e.getMessage() : "Tool execution failed")),
                        null,
                        null
                );
            } catch (Exception ignored) {
                return new ToolExecutionResult("{\"error\":\"Tool execution failed\"}", null, null);
            }
        }
    }

    private ToolExecutionResult ok(Object payload, String label) throws Exception {
        return new ToolExecutionResult(objectMapper.writeValueAsString(payload), label, null);
    }

    private ToolExecutionResult ok(Object payload, String label, UiActionDto uiAction) throws Exception {
        return new ToolExecutionResult(objectMapper.writeValueAsString(payload), label, uiAction);
    }

    private ToolExecutionResult okRefresh(Object payload, String label) throws Exception {
        return new ToolExecutionResult(
                objectMapper.writeValueAsString(payload),
                label,
                new UiActionDto("REFRESH_VIEW", null, "Refreshed view")
        );
    }

    private ToolExecutionResult requireConfirmation(String summary) throws Exception {
        return new ToolExecutionResult(
                objectMapper.writeValueAsString(Map.of(
                        "status", "CONFIRMATION_REQUIRED",
                        "summary", summary,
                        "instruction", "Ask the user to confirm before calling this tool again with confirmed=true."
                )),
                null,
                new UiActionDto("CONFIRM_PROMPT", summary, "Confirmation required")
        );
    }

    private boolean isConfirmed(JsonNode args) {
        return args != null && args.hasNonNull("confirmed") && args.get("confirmed").asBoolean(false);
    }

    private Map<String, String> allowedPagesForRole(String role) {
        return switch (role) {
            case "CUSTOMER" -> CUSTOMER_PAGES;
            case "RETAILER" -> RETAILER_PAGES;
            case "ADMIN" -> ADMIN_PAGES;
            default -> GUEST_PAGES;
        };
    }

    private void requireAuth(UserPrincipal principal) {
        if (principal == null) {
            throw new SecurityException("Authentication required to perform this action.");
        }
    }

    private void requireRole(String actualRole, String requiredRole) {
        if (!requiredRole.equals(actualRole)) {
            throw new SecurityException("This action requires " + requiredRole + " role.");
        }
    }

    private String reqStr(JsonNode args, String field) {
        if (args == null || !args.hasNonNull(field) || args.get(field).asText().isBlank()) {
            throw new IllegalArgumentException("Missing required parameter: " + field);
        }
        return args.get(field).asText();
    }

    private String optStr(JsonNode args, String field) {
        if (args == null || !args.hasNonNull(field)) {
            return null;
        }
        String val = args.get(field).asText();
        return val.isBlank() ? null : val;
    }

    private Map<String, Object> tool(String name, String description, Map<String, Object> properties, List<String> required) {
        Map<String, Object> parameters = new LinkedHashMap<>();
        parameters.put("type", "object");
        parameters.put("properties", properties);
        if (!required.isEmpty()) {
            parameters.put("required", required);
        }

        Map<String, Object> function = new LinkedHashMap<>();
        function.put("name", name);
        function.put("description", description);
        function.put("parameters", parameters);

        return Map.of("type", "function", "function", function);
    }

    private Map<String, Object> prop(String type, String description) {
        return Map.of("type", type, "description", description);
    }

    private Map<String, Object> propEnum(String description, List<String> values) {
        return Map.of("type", "string", "description", description, "enum", values);
    }

    private <T> void validateDto(T dto) {
        if (validator == null || dto == null) {
            return;
        }
        Set<ConstraintViolation<T>> violations = validator.validate(dto);
        if (!violations.isEmpty()) {
            String message = violations.stream()
                    .map(v -> v.getPropertyPath() + ": " + v.getMessage())
                    .collect(Collectors.joining("; "));
            throw new IllegalArgumentException(message);
        }
    }
}
