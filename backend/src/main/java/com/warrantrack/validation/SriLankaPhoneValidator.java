package com.warrantrack.validation;

import jakarta.validation.ConstraintValidator;
import jakarta.validation.ConstraintValidatorContext;

import java.util.regex.Pattern;

public class SriLankaPhoneValidator implements ConstraintValidator<SriLankaPhone, String> {

    public static final String ERROR_MESSAGE =
            "Please enter a valid Sri Lankan phone number (e.g. +94 77 123 4567 or 0771234567)";

    private static final Pattern ALLOWED_CHARS_PATTERN = Pattern.compile("^[0-9+\\-().\\s]+$");
    private static final Pattern SRI_LANKA_PHONE_PATTERN = Pattern.compile(
            "^(?:0|\\+94|0094|94)[1-9]\\d{8}$"
    );

    @Override
    public boolean isValid(String value, ConstraintValidatorContext context) {
        if (value == null || value.isBlank()) {
            return true;
        }
        return isValidPhone(value);
    }

    public static boolean isValidPhone(String value) {
        return extractNationalDigits(value) != null;
    }

    /**
     * Normalizes any valid Sri Lankan phone number (e.g. 0771234567, +94771234567, 0094771234567)
     * into "+94 XX XXX XXXX".
     */
    public static String formatToInternational(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        if (trimmed.isEmpty()) {
            return "";
        }
        String national = extractNationalDigits(trimmed);
        if (national == null) {
            return trimmed;
        }
        return "+94 " + national.substring(0, 2) + " " + national.substring(2, 5) + " " + national.substring(5);
    }

    private static String extractNationalDigits(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        if (trimmed.isEmpty() || !ALLOWED_CHARS_PATTERN.matcher(trimmed).matches()) {
            return null;
        }
        String normalized = trimmed.replaceAll("[\\s\\-().]", "");
        if (!SRI_LANKA_PHONE_PATTERN.matcher(normalized).matches()) {
            return null;
        }
        if (normalized.startsWith("+94")) {
            return normalized.substring(3);
        }
        if (normalized.startsWith("0094")) {
            return normalized.substring(4);
        }
        if (normalized.startsWith("94")) {
            return normalized.substring(2);
        }
        if (normalized.startsWith("0")) {
            return normalized.substring(1);
        }
        return null;
    }
}
