package com.warrantrack.e2e.tests;

import com.warrantrack.e2e.base.BaseE2ETest;
import com.warrantrack.e2e.pages.PublicVerifyPage;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertTrue;

/**
 * End-to-end tests for the Public QR Warranty Verification Certificate screen.
 */
public class PublicVerifyE2ETest extends BaseE2ETest {

    @Test
    @DisplayName("Invalid public verify token shows verification failed state and allows returning home")
    public void testInvalidPublicVerifyToken() {
        navigateTo("/verify/test-qr-token-12345");
        PublicVerifyPage verifyPage = new PublicVerifyPage(driver);

        assertTrue(verifyPage.isLoaded(), "Public verify page should finish loading");
        assertTrue(verifyPage.isVerificationFailedDisplayed(),
                "Unrecognized QR token should display Verification Failed");

        verifyPage.clickReturnHome();
        assertTrue(verifyPage.waitForUrlContains("/"), "Return to Home should navigate back to landing page");
    }
}
