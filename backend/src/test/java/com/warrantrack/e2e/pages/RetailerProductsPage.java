package com.warrantrack.e2e.pages;

import org.openqa.selenium.By;
import org.openqa.selenium.NoSuchElementException;
import org.openqa.selenium.WebDriver;

/**
 * Page object for Retailer Product Catalog Management ("/retailer/products").
 */
public class RetailerProductsPage extends BasePage {

    private final By heading = By.xpath("//h1[contains(text(), 'Product Catalog')]");
    private final By addProductBtn = By.xpath("//button[contains(., 'Add New Product') or contains(., 'Add Product')]");
    private final By searchInput = By.xpath("//input[contains(@placeholder, 'Search products')]");
    private final By nameInput = By.xpath("//input[contains(@placeholder, 'Smart TV') or @name='name']");
    private final By brandInput = By.xpath("//input[contains(@placeholder, 'Sony') or @name='brand']");
    private final By modelInput = By.xpath("//input[contains(@placeholder, 'KD-55X80K') or @name='model']");
    private final By categorySelect = By.xpath("//select[@name='category']");
    private final By customCategoryInput = By.xpath("//input[@name='customCategory']");
    private final By priceInput = By.xpath("(//form//input[@type='number'])[1]");
    private final By stockInput = By.xpath("(//form//input[@type='number'])[2]");
    private final By saveBtn = By.xpath("//button[@type='submit' and (contains(., 'Create Product') or contains(., 'Save Changes'))]");
    private final By successAlert = By.xpath("//div[@role='alert' and contains(@class, 'bg-emerald-50')]");

    public RetailerProductsPage(WebDriver driver) {
        super(driver);
    }

    public boolean isLoaded() {
        return waitForUrlContains("/retailer/products") && isElementDisplayed(heading);
    }

    public void clickAddProduct() {
        click(addProductBtn);
    }

    public void fillProductDetails(String name, String brand, String model, String category, String price, String stock) {
        type(nameInput, name);
        type(brandInput, brand);
        type(modelInput, model);
        try {
            selectDropdownByText(categorySelect, category);
        } catch (NoSuchElementException e) {
            selectDropdownByValue(categorySelect, "OTHER");
            type(customCategoryInput, category);
        }
        type(priceInput, price);
        type(stockInput, stock);
    }

    public void clickSave() {
        click(saveBtn);
    }

    public void createProduct(String name, String brand, String model, String category, String price, String stock) {
        clickAddProduct();
        fillProductDetails(name, brand, model, category, price, stock);
        clickSave();
    }

    public void searchProduct(String query) {
        type(searchInput, query);
    }

    public boolean isProductVisible(String productName) {
        By productHeading = By.xpath("//*[contains(text(), '" + productName + "')]");
        return isElementDisplayed(productHeading);
    }

    public boolean isSuccessAlertDisplayed() {
        return isElementDisplayed(successAlert);
    }
}
