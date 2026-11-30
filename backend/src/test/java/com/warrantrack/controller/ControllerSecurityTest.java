package com.warrantrack.controller;

import com.warrantrack.config.SecurityConfig;
import com.warrantrack.dto.PagedResponse;
import com.warrantrack.dto.analytics.PlatformAnalyticsResponse;
import com.warrantrack.dto.billing.BillResponse;
import com.warrantrack.dto.warranty.PublicWarrantyResponse;
import com.warrantrack.model.enums.AccountStatus;
import com.warrantrack.model.enums.WarrantyStatus;
import com.warrantrack.security.CustomUserDetailsService;
import com.warrantrack.security.JwtTokenProvider;
import com.warrantrack.security.UserPrincipal;
import com.warrantrack.service.*;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Import;
import org.springframework.data.mongodb.core.mapping.MongoMappingContext;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.test.web.servlet.MockMvc;

import java.util.List;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(controllers = {PublicController.class, AdminController.class, BillingController.class})
@Import(SecurityConfig.class)
class ControllerSecurityTest {

    @Autowired
    private MockMvc mockMvc;

    @MockBean
    private JwtTokenProvider jwtTokenProvider;
    @MockBean
    private CustomUserDetailsService customUserDetailsService;
    @MockBean
    private WarrantyService warrantyService;
    @MockBean
    private AdminService adminService;
    @MockBean
    private ClaimService claimService;
    @MockBean
    private AuditService auditService;
    @MockBean
    private BillingService billingService;

    @TestConfiguration
    static class MongoAuditingTestConfig {
        @Bean
        public MongoMappingContext mongoMappingContext() {
            return new MongoMappingContext();
        }
    }

    private UserPrincipal principal(String id, String role) {
        return new UserPrincipal(
                id,
                role,
                role.toLowerCase() + "@example.com",
                "encoded",
                role,
                true,
                AccountStatus.ACTIVE,
                List.of(new SimpleGrantedAuthority("ROLE_" + role))
        );
    }

    @Test
    @DisplayName("Public QR verification endpoint is accessible without authentication")
    void publicVerify_PermitsAnonymous() throws Exception {
        PublicWarrantyResponse res = PublicWarrantyResponse.builder()
                .verificationStatus("VERIFIED_ACTIVE")
                .productName("Smart TV")
                .status(WarrantyStatus.ACTIVE)
                .currentlyValid(true)
                .build();
        when(warrantyService.verifyPublicWarranty("qr-123")).thenReturn(res);

        mockMvc.perform(get("/api/public/warranties/verify/qr-123"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.productName").value("Smart TV"));
    }

    @Test
    @DisplayName("Admin dashboard rejects unauthenticated and non-ADMIN users, allows ADMIN")
    void adminDashboard_RbacEnforced() throws Exception {
        when(adminService.getPlatformAnalytics()).thenReturn(PlatformAnalyticsResponse.builder().build());

        mockMvc.perform(get("/api/admin/dashboard"))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/admin/dashboard").with(user(principal("cust-1", "CUSTOMER"))))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/admin/dashboard").with(user(principal("ret-1", "RETAILER"))))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/admin/dashboard").with(user(principal("admin-1", "ADMIN"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true));
    }

    @Test
    @DisplayName("Retailer bills endpoint rejects CUSTOMER and allows RETAILER")
    void retailerBills_RbacEnforced() throws Exception {
        when(billingService.getRetailerBills(eq("ret-1"), any()))
                .thenReturn(PagedResponse.<BillResponse>builder().content(List.of()).build());

        mockMvc.perform(get("/api/bills"))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/bills").with(user(principal("cust-1", "CUSTOMER"))))
                .andExpect(status().isForbidden());

        mockMvc.perform(get("/api/bills").with(user(principal("ret-1", "RETAILER"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true));
    }
}
