package com.warrantrack.e2e.config;

import java.time.Duration;

/**
 * Global configuration parameters for the Selenium E2E test suite.
 * Values can be overridden at runtime via system properties or environment variables:
 * e.g. -De2e.base.url=http://localhost:5173 -De2e.browser=chrome -De2e.headless=true
 */
public class TestConfig {

    public static final String BASE_URL = System.getProperty(
            "e2e.base.url",
            System.getenv().getOrDefault("E2E_BASE_URL", "http://localhost:5173")
    );

    public static final String BROWSER = System.getProperty(
            "e2e.browser",
            System.getenv().getOrDefault("E2E_BROWSER", "chrome")
    ).toLowerCase();

    public static final boolean HEADLESS = Boolean.parseBoolean(
            System.getProperty(
                    "e2e.headless",
                    System.getenv().getOrDefault("E2E_HEADLESS", "true")
            )
    );

    public static final Duration IMPLICIT_WAIT = Duration.ofSeconds(
            Long.parseLong(System.getProperty("e2e.implicit.wait.sec", "5"))
    );

    public static final Duration EXPLICIT_WAIT = Duration.ofSeconds(
            Long.parseLong(System.getProperty("e2e.explicit.wait.sec", "12"))
    );

    public static final String ADMIN_EMAIL = System.getProperty(
            "e2e.admin.email",
            System.getenv().getOrDefault("E2E_ADMIN_EMAIL", "admin@warrantrack.com")
    );

    public static final String ADMIN_PASSWORD = System.getProperty(
            "e2e.admin.password",
            System.getenv().getOrDefault("E2E_ADMIN_PASSWORD", "admin123")
    );

    public static final String RETAILER_EMAIL = System.getProperty(
            "e2e.retailer.email",
            System.getenv().getOrDefault("E2E_RETAILER_EMAIL", "retailer@example.com")
    );

    public static final String RETAILER_PASSWORD = System.getProperty(
            "e2e.retailer.password",
            System.getenv().getOrDefault("E2E_RETAILER_PASSWORD", "Password@123")
    );

    public static final String CUSTOMER_EMAIL = System.getProperty(
            "e2e.customer.email",
            System.getenv().getOrDefault("E2E_CUSTOMER_EMAIL", "customer@example.com")
    );

    public static final String CUSTOMER_PASSWORD = System.getProperty(
            "e2e.customer.password",
            System.getenv().getOrDefault("E2E_CUSTOMER_PASSWORD", "Password@123")
    );

    private TestConfig() {
        // static constants container
    }
}
