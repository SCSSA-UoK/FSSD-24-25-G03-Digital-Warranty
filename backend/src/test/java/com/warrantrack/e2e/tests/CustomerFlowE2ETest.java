package com.warrantrack.e2e.tests;

import com.warrantrack.e2e.base.BaseE2ETest;
import com.warrantrack.e2e.config.TestConfig;
import com.warrantrack.e2e.pages.CustomerDashboardPage;
import com.warrantrack.e2e.pages.CustomerWarrantiesPage;
import com.warrantrack.e2e.pages.LoginPage;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertTrue;

/**
 * End-to-end tests for the Customer Portal workflows.
 */
public class CustomerFlowE2ETest extends BaseE2ETest {

    @Test
    @DisplayName("Protected customer routes should redirect unauthenticated user to login")
    public void testCustomerProtectedRoutesRedirect() {
        navigateTo("/customer");
        LoginPage loginPage = new LoginPage(driver);
        assertTrue(loginPage.isLoaded() && driver.getCurrentUrl().contains("/login"),
                "Unauthenticated access to /customer should redirect to /login");
    }

    @Test
    @DisplayName("Customer warranties route requires authentication")
    public void testWarrantiesProtectedRoute() {
        navigateTo("/customer/warranties");
        LoginPage loginPage = new LoginPage(driver);
        assertTrue(loginPage.isLoaded() && driver.getCurrentUrl().contains("/login"),
                "Unauthenticated access to /customer/warranties should redirect to /login");
    }

    @Test
    @DisplayName("Authenticated customer can navigate across dashboard, warranties, find purchases, and claims")
    public void testCustomerPortalWorkflows() {
        navigateTo("/login");
        LoginPage loginPage = new LoginPage(driver);
        assertTrue(loginPage.isLoaded(), "Login page should load");

        loginPage.login(TestConfig.CUSTOMER_EMAIL, TestConfig.CUSTOMER_PASSWORD);

        CustomerDashboardPage dashboard = new CustomerDashboardPage(driver);
        assertTrue(dashboard.isLoaded(), "Customer dashboard should load after login");

        dashboard.navigateToWarranties();
        CustomerWarrantiesPage warranties = new CustomerWarrantiesPage(driver);
        assertTrue(warranties.isLoaded(), "Customer warranties page should load");

        dashboard.navigateToFindPurchases();
        assertTrue(warranties.waitForUrlContains("/customer/find-purchases"),
                "Find purchases page should load");

        dashboard.navigateToClaims();
        assertTrue(warranties.waitForUrlContains("/customer/claims"),
                "Customer claims page should load");
    }
}
