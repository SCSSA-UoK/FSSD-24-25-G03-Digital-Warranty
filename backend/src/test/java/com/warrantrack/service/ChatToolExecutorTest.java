package com.warrantrack.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.warrantrack.model.enums.AccountStatus;
import com.warrantrack.security.UserPrincipal;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.core.authority.SimpleGrantedAuthority;

import java.util.List;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class ChatToolExecutorTest {

    @Mock private WarrantyService warrantyService;
    @Mock private ClaimService claimService;
    @Mock private ProductService productService;
    @Mock private AdminService adminService;
    @Mock private AnalyticsService analyticsService;
    @Mock private NotificationService notificationService;
    @Mock private CustomerLinkingService linkingService;
    @Mock private BillingService billingService;
    @Mock private AuditService auditService;

    private ObjectMapper objectMapper;
    private ChatToolExecutor executor;

    @BeforeEach
    void setUp() {
        objectMapper = new ObjectMapper();
        executor = new ChatToolExecutor(
                warrantyService,
                claimService,
                productService,
                adminService,
                analyticsService,
                notificationService,
                linkingService,
                billingService,
                auditService,
                objectMapper
        );
    }

    private UserPrincipal principal(String id, String email, String role) {
        return new UserPrincipal(
                id,
                email,
                email,
                "hash",
                role,
                true,
                AccountStatus.ACTIVE,
                List.of(new SimpleGrantedAuthority("ROLE_" + role))
        );
    }

    @Test
    void guestCannotExecuteCustomerOrAdminTools() throws Exception {
        JsonNode emptyArgs = objectMapper.readTree("{}");

        var warrantyRes = executor.executeTool("get_my_warranties", emptyArgs, null);
        assertTrue(warrantyRes.jsonResult().contains("requires CUSTOMER role"));

        var removeArgs = objectMapper.readTree("{\"customerId\":\"c1\",\"confirmed\":true}");
        var removeRes = executor.executeTool("remove_customer", removeArgs, null);
        assertTrue(removeRes.jsonResult().contains("requires ADMIN role"));
        verifyNoInteractions(adminService);
    }

    @Test
    void customerCannotNavigateToAdminOrCreateProduct() throws Exception {
        UserPrincipal customer = principal("cust-1", "cust@example.com", "CUSTOMER");

        JsonNode navArgs = objectMapper.readTree("{\"page\":\"retailer_applications\"}");
        var navRes = executor.executeTool("navigate_to_page", navArgs, customer);
        assertTrue(navRes.jsonResult().contains("not accessible for your role"));
        assertNull(navRes.uiAction());

        JsonNode prodArgs = objectMapper.readTree("{\"name\":\"TV\",\"brand\":\"Sony\",\"model\":\"X1\",\"category\":\"TV\",\"price\":500,\"stockQuantity\":5}");
        var prodRes = executor.executeTool("create_product", prodArgs, customer);
        assertTrue(prodRes.jsonResult().contains("requires RETAILER role"));
        verifyNoInteractions(productService);
    }

    @Test
    void adminRemoveCustomerRequiresConfirmationFirst() throws Exception {
        UserPrincipal admin = principal("admin-1", "admin@warrantrack.com", "ADMIN");

        JsonNode unconfirmedArgs = objectMapper.readTree("{\"customerId\":\"cust-1\"}");
        var promptRes = executor.executeTool("remove_customer", unconfirmedArgs, admin);
        assertTrue(promptRes.jsonResult().contains("CONFIRMATION_REQUIRED"));
        assertNotNull(promptRes.uiAction());
        assertEquals("CONFIRM_PROMPT", promptRes.uiAction().getType());
        verifyNoInteractions(adminService);

        JsonNode confirmedArgs = objectMapper.readTree("{\"customerId\":\"cust-1\",\"confirmed\":true}");
        var execRes = executor.executeTool("remove_customer", confirmedArgs, admin);
        assertTrue(execRes.jsonResult().contains("\"removed\":true"));
        assertNotNull(execRes.uiAction());
        assertEquals("REFRESH_VIEW", execRes.uiAction().getType());
        verify(adminService).deleteCustomer("cust-1", "admin-1", "admin@warrantrack.com");
    }

    @Test
    void retailerCanNavigateToPosBillingButNotAdmin() throws Exception {
        UserPrincipal retailer = principal("ret-1", "ret@example.com", "RETAILER");

        JsonNode posArgs = objectMapper.readTree("{\"page\":\"pos_billing\"}");
        var posRes = executor.executeTool("navigate_to_page", posArgs, retailer);
        assertNotNull(posRes.uiAction());
        assertEquals("NAVIGATE", posRes.uiAction().getType());
        assertEquals("/retailer/pos", posRes.uiAction().getTarget());

        JsonNode adminArgs = objectMapper.readTree("{\"page\":\"audit_logs\"}");
        var adminRes = executor.executeTool("navigate_to_page", adminArgs, retailer);
        assertTrue(adminRes.jsonResult().contains("not accessible for your role"));
    }
}
