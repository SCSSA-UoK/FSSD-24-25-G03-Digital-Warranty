package com.warrantrack.e2e.tests;

import com.warrantrack.e2e.base.BaseE2ETest;
import com.warrantrack.e2e.config.TestConfig;
import com.warrantrack.e2e.pages.ForgotPasswordPage;
import com.warrantrack.e2e.pages.LandingPage;
import com.warrantrack.e2e.pages.LoginPage;
import com.warrantrack.e2e.pages.RegisterCustomerPage;
import com.warrantrack.e2e.pages.RegisterRetailerPage;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;

/**
 * End-to-end tests for Public Landing, Theme Switching, and Authentication workflows.
 */
public class AuthE2ETest extends BaseE2ETest {

    @Test
    @DisplayName("Landing Page should load hero title and brand identity")
    public void testLandingPageLoads() {
        navigateTo("/");
        LandingPage landingPage = new LandingPage(driver);

        assertTrue(landingPage.isLoaded(), "Landing page hero title should be visible");
        assertTrue(landingPage.getHeroTitle().toLowerCase().contains("warranty")
                        || landingPage.getHeroTitle().toLowerCase().contains("receipts"),
                "Hero heading should contain warranty messaging");
    }

    @Test
    @DisplayName("Theme toggle should switch between Light and Dark mode")
    public void testThemeToggle() {
        navigateTo("/");
        LandingPage landingPage = new LandingPage(driver);
        assertTrue(landingPage.isLoaded());

        boolean initialMode = landingPage.isDarkMode();
        landingPage.toggleTheme();
        boolean toggledMode = landingPage.isDarkMode();

        assertNotEquals(initialMode, toggledMode, "Toggling theme should switch html dark class");
    }

    @Test
    @DisplayName("Login with invalid credentials should display friendly error alert")
    public void testLoginWithInvalidCredentials() {
        navigateTo("/login");
        LoginPage loginPage = new LoginPage(driver);
        assertTrue(loginPage.isLoaded(), "Login page should be loaded");

        loginPage.login("nonexistent_user@example.com", "WrongPassword123!");

        assertTrue(loginPage.isErrorDisplayed(), "Error banner should be displayed on invalid login");
    }

    @Test
    @DisplayName("Customer registration submits valid details and shows verification prompt")
    public void testCustomerRegistrationSubmission() {
        navigateTo("/register");
        RegisterCustomerPage registerPage = new RegisterCustomerPage(driver);
        assertTrue(registerPage.isLoaded(), "Customer registration page should be loaded");

        registerPage.fillForm(
                "Jane Doe",
                "janedoe" + System.currentTimeMillis() + "@example.com",
                "+12345678901",
                "Secret@123",
                "Secret@123"
        );
        registerPage.clickSubmit();

        assertTrue(registerPage.isSuccessDisplayed() || driver.getCurrentUrl().contains("/verify-email"),
                "Customer registration should succeed and prompt for email verification");
    }

    @Test
    @DisplayName("Retailer registration submits business application and shows confirmation")
    public void testRetailerRegistrationSubmission() {
        navigateTo("/register/retailer");
        RegisterRetailerPage retailerPage = new RegisterRetailerPage(driver);
        assertTrue(retailerPage.isLoaded(), "Retailer registration page should be loaded");

        long ts = System.currentTimeMillis();
        retailerPage.fillRetailerForm(
                "Apex Electronics " + ts,
                "BRN-" + ts,
                "Marcus Vance",
                "marcus" + ts + "@apex.com",
                "ApexSecret@123",
                "ApexSecret@123",
                "+19876543210",
                "100 Commerce Way, Tech Park"
        );
        retailerPage.clickSubmit();

        assertTrue(retailerPage.isSuccessDisplayed() || driver.getCurrentUrl().contains("/verify-email"),
                "Retailer registration should succeed and show confirmation");
    }

    @Test
    @DisplayName("Forgot password should progress to OTP verification step on valid email submission")
    public void testForgotPasswordFlow() {
        navigateTo("/forgot-password");
        ForgotPasswordPage forgotPage = new ForgotPasswordPage(driver);
        assertTrue(forgotPage.isLoaded(), "Forgot password page should load");

        forgotPage.requestOtp(TestConfig.CUSTOMER_EMAIL);
        assertTrue(forgotPage.isOtpInputDisplayed() || forgotPage.isSuccessDisplayed(),
                "Forgot password should progress to OTP input or show success status");
    }
}
