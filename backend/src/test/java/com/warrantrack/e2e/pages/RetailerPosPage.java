package com.warrantrack.e2e.pages;

import org.openqa.selenium.By;
import org.openqa.selenium.WebDriver;

/**
 * Page object for Retailer POS Billing & Warranty Issuance ("/retailer/pos").
 */
public class RetailerPosPage extends BasePage {

    private final By productSearchInput = By.xpath("//input[contains(@placeholder, 'Search') or contains(@placeholder, 'catalog') or contains(@placeholder, 'product')]");
    private final By customerNameInput = By.xpath("//label[contains(., 'Customer Full Name')]/following-sibling::input | //input[@placeholder='e.g. John Doe']");
    private final By customerPhoneInput = By.xpath("//label[contains(., 'Phone Number')]/following-sibling::input | //input[@placeholder='e.g. +1 (555) 000-0000']");
    private final By serialNumberInput = By.xpath("//input[contains(@title, 'Physical Serial Number')]");
    private final By exactTenderBtn = By.xpath("//button[@title='Fill exact amount']");
    private final By checkoutBtn = By.xpath("//button[contains(., 'Complete Sale & Print')]");
    private final By invoiceModal = By.xpath("//div[contains(@class, 'fixed')]//*[contains(text(), 'Tax Invoice') or contains(text(), 'Receipt') or contains(text(), 'Bill')]");

    public RetailerPosPage(WebDriver driver) {
        super(driver);
    }

    public boolean isLoaded() {
        return waitForUrlContains("/retailer/pos") && isElementDisplayed(checkoutBtn);
    }

    public void searchAndAddProduct(String productName) {
        type(productSearchInput, productName);
        By productCard = By.xpath("//h4[contains(text(), '" + productName + "')]/ancestor::div[contains(@class, 'cursor-pointer')]");
        click(productCard);
    }

    public void enterCustomerDetails(String name, String phone) {
        type(customerNameInput, name);
        type(customerPhoneInput, phone);
    }

    public void enterFirstSerialNumber(String serial) {
        if (isElementDisplayed(serialNumberInput)) {
            type(serialNumberInput, serial);
        }
    }

    public void clickExactTender() {
        if (isElementDisplayed(exactTenderBtn)) {
            click(exactTenderBtn);
        }
    }

    public void completeSale() {
        click(checkoutBtn);
    }

    public boolean isInvoiceModalDisplayed() {
        return isElementDisplayed(invoiceModal);
    }
}
