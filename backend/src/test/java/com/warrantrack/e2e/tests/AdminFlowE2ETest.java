package com.warrantrack.e2e.tests;

import com.warrantrack.e2e.base.BaseE2ETest;
import com.warrantrack.e2e.config.TestConfig;
import com.warrantrack.e2e.pages.AdminDashboardPage;
import com.warrantrack.e2e.pages.LoginPage;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertTrue;

/**
 * End-to-end tests for Admin platform management workflows.
 */
public class AdminFlowE2ETest extends BaseE2ETest {

    @Test
    @DisplayName("Protected admin dashboard redirects unauthenticated user to login")
    public void testAdminProtectedRouteRedirect() {
        navigateTo("/admin");
        LoginPage loginPage = new LoginPage(driver);
        assertTrue(loginPage.isLoaded() && driver.getCurrentUrl().contains("/login"),
                "Unauthenticated access to /admin should redirect to /login");
    }

    @Test
    @DisplayName("Admin audit logs route requires admin authentication")
    public void testAdminAuditLogsProtectedRoute() {
        navigateTo("/admin/audit-logs");
        LoginPage loginPage = new LoginPage(driver);
        assertTrue(loginPage.isLoaded() && driver.getCurrentUrl().contains("/login"),
                "Unauthenticated access to /admin/audit-logs should redirect to /login");
    }

    @Test
    @DisplayName("Authenticated admin can navigate across Retailers, Customers, Claims, and Audit Logs")
    public void testAdminNavigation() {
        navigateTo("/login");
        LoginPage loginPage = new LoginPage(driver);
        assertTrue(loginPage.isLoaded(), "Login page should load");

        loginPage.login(TestConfig.ADMIN_EMAIL, TestConfig.ADMIN_PASSWORD);

        AdminDashboardPage adminPage = new AdminDashboardPage(driver);
        assertTrue(adminPage.isLoaded(), "Admin dashboard should load after login");

        adminPage.navigateToRetailers();
        assertTrue(adminPage.waitForUrlContains("/admin/retailers"), "Retailer applications page should load");

        adminPage.navigateToCustomers();
        assertTrue(adminPage.waitForUrlContains("/admin/customers"), "Customers list page should load");

        adminPage.navigateToClaims();
        assertTrue(adminPage.waitForUrlContains("/admin/claims"), "Platform claims page should load");

        adminPage.navigateToAuditLogs();
        assertTrue(adminPage.waitForUrlContains("/admin/audit-logs"), "Audit logs page should load");
    }
}
