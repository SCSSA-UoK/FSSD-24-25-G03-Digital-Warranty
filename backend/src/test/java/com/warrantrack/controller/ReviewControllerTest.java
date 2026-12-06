package com.warrantrack.controller;

import com.warrantrack.config.SecurityConfig;
import com.warrantrack.dto.review.PlatformReviewResponse;
import com.warrantrack.dto.review.PlatformReviewSummaryResponse;
import com.warrantrack.model.enums.AccountStatus;
import com.warrantrack.model.enums.Role;
import com.warrantrack.security.CustomUserDetailsService;
import com.warrantrack.security.JwtTokenProvider;
import com.warrantrack.security.UserPrincipal;
import com.warrantrack.service.PlatformReviewService;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Import;
import org.springframework.data.mongodb.core.mapping.MongoMappingContext;
import org.springframework.http.MediaType;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.test.web.servlet.MockMvc;

import java.time.Instant;
import java.util.List;
import java.util.Map;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(controllers = ReviewController.class)
@Import(SecurityConfig.class)
class ReviewControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockBean
    private JwtTokenProvider jwtTokenProvider;

    @MockBean
    private CustomUserDetailsService customUserDetailsService;

    @MockBean
    private PlatformReviewService platformReviewService;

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
                role.toLowerCase() + "@example.com",
                role.toLowerCase() + "@example.com",
                "encoded",
                role,
                true,
                AccountStatus.ACTIVE,
                List.of(new SimpleGrantedAuthority("ROLE_" + role))
        );
    }

    @Test
    @DisplayName("GET /api/public/reviews is accessible anonymously with Cache-Control: no-store")
    void getPublicReviews_permitsAnonymous() throws Exception {
        PlatformReviewResponse review = new PlatformReviewResponse(
                "rev-1",
                "cust-1",
                "Ayesha K.",
                Role.CUSTOMER,
                "Verified Customer",
                null,
                5,
                "Seamless digital warranty wallet!",
                Instant.now(),
                Instant.now()
        );
        PlatformReviewSummaryResponse summary = new PlatformReviewSummaryResponse(
                5.0,
                1L,
                Map.of(5, 1L, 4, 0L, 3, 0L, 2, 0L, 1, 0L),
                List.of(review)
        );
        when(platformReviewService.getPublicReviewSummary()).thenReturn(summary);

        mockMvc.perform(get("/api/public/reviews"))
                .andExpect(status().isOk())
                .andExpect(header().string("Cache-Control", "no-store"))
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.averageRating").value(5.0))
                .andExpect(jsonPath("$.data.totalReviews").value(1))
                .andExpect(jsonPath("$.data.reviews[0].authorName").value("Ayesha K."));
    }

    @Test
    @DisplayName("Authenticated review endpoints reject anonymous callers")
    void authenticatedEndpoints_rejectAnonymous() throws Exception {
        mockMvc.perform(get("/api/reviews/me"))
                .andExpect(status().isForbidden());

        mockMvc.perform(post("/api/reviews")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"rating\":5,\"comment\":\"Great platform!\"}"))
                .andExpect(status().isForbidden());

        mockMvc.perform(delete("/api/reviews/me"))
                .andExpect(status().isForbidden());
    }

    @Test
    @DisplayName("POST and PUT /api/reviews allow authenticated users to submit and update reviews")
    void submitAndUpdateReview_allowsAuthenticatedUser() throws Exception {
        PlatformReviewResponse saved = new PlatformReviewResponse(
                "rev-1",
                "cust-1",
                "Ayesha K.",
                Role.CUSTOMER,
                "Verified Customer",
                null,
                5,
                "Great platform!",
                Instant.now(),
                Instant.now()
        );
        when(platformReviewService.submitOrUpdateReview(eq("cust-1"), any())).thenReturn(saved);

        mockMvc.perform(post("/api/reviews")
                        .with(user(principal("cust-1", "CUSTOMER")))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"rating\":5,\"comment\":\"Great platform!\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.rating").value(5));

        mockMvc.perform(put("/api/reviews")
                        .with(user(principal("cust-1", "CUSTOMER")))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"rating\":5,\"comment\":\"Great platform!\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true));
    }

    @Test
    @DisplayName("POST /api/reviews rejects invalid rating or too-short comment")
    void submitReview_validatesPayload() throws Exception {
        mockMvc.perform(post("/api/reviews")
                        .with(user(principal("cust-1", "CUSTOMER")))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"rating\":6,\"comment\":\"ok\"}"))
                .andExpect(status().isBadRequest());
    }

    @Test
    @DisplayName("DELETE /api/reviews/{id} enforces ADMIN role")
    void deleteReviewAsAdmin_enforcesAdminRole() throws Exception {
        mockMvc.perform(delete("/api/reviews/rev-1")
                        .with(user(principal("cust-1", "CUSTOMER"))))
                .andExpect(status().isForbidden());

        mockMvc.perform(delete("/api/reviews/rev-1")
                        .with(user(principal("admin-1", "ADMIN"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true));

        verify(platformReviewService).deleteReviewAsAdmin("admin-1", "admin@example.com", "rev-1");
    }
}
