package com.warrantrack.e2e.tests;

import com.warrantrack.e2e.base.BaseE2ETest;
import com.warrantrack.e2e.config.TestConfig;
import com.warrantrack.e2e.pages.LoginPage;
import com.warrantrack.e2e.pages.RetailerDashboardPage;
import com.warrantrack.e2e.pages.RetailerPosPage;
import com.warrantrack.e2e.pages.RetailerProductsPage;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertTrue;

/**
 * End-to-end tests for Retailer Portal workflows (Product Catalog + POS Billing).
 */
public class RetailerFlowE2ETest extends BaseE2ETest {

    @Test
    @DisplayName("Protected retailer routes redirect unauthenticated user to login")
    public void testRetailerProtectedRoutesRedirect() {
        navigateTo("/retailer");
        LoginPage loginPage = new LoginPage(driver);
        assertTrue(loginPage.isLoaded() && driver.getCurrentUrl().contains("/login"),
                "Unauthenticated access to /retailer should redirect to /login");
    }

    @Test
    @DisplayName("Retailer POS route requires retailer authentication")
    public void testRetailerPosProtectedRoute() {
        navigateTo("/retailer/pos");
        LoginPage loginPage = new LoginPage(driver);
        assertTrue(loginPage.isLoaded() && driver.getCurrentUrl().contains("/login"),
                "Unauthenticated access to /retailer/pos should redirect to /login");
    }

    @Test
    @DisplayName("Retailer can create a product and issue a POS warranty bill end-to-end")
    public void testRetailerCreateProductAndPosCheckout() {
        navigateTo("/login");
        LoginPage loginPage = new LoginPage(driver);
        assertTrue(loginPage.isLoaded(), "Login page should load");

        loginPage.login(TestConfig.RETAILER_EMAIL, TestConfig.RETAILER_PASSWORD);

        RetailerDashboardPage dashboard = new RetailerDashboardPage(driver);
        assertTrue(dashboard.isLoaded(), "Retailer dashboard should load after login");

        // Step 1: Create a new product in the catalog
        dashboard.navigateToProducts();
        RetailerProductsPage productsPage = new RetailerProductsPage(driver);
        assertTrue(productsPage.isLoaded(), "Retailer products page should load");

        long ts = System.currentTimeMillis();
        String productName = "E2E Smart TV " + ts;
        productsPage.createProduct(productName, "Sony", "KD-" + ts, "Televisions", "499.99", "5");

        assertTrue(productsPage.isSuccessAlertDisplayed() || productsPage.isProductVisible(productName),
                "Newly created product should appear in catalog");

        // Step 2: Issue a POS bill & digital warranty for the newly created product
        dashboard.navigateToPos();
        RetailerPosPage posPage = new RetailerPosPage(driver);
        assertTrue(posPage.isLoaded(), "Retailer POS page should load");

        posPage.searchAndAddProduct(productName);
        posPage.enterCustomerDetails("E2E Walkin Customer", String.format("077%07d", ts % 10000000));
        posPage.enterFirstSerialNumber("SN-E2E-" + ts);
        posPage.clickExactTender();
        posPage.completeSale();

        assertTrue(posPage.isInvoiceModalDisplayed(),
                "Tax invoice / warranty receipt modal should be displayed after checkout");
    }
}
