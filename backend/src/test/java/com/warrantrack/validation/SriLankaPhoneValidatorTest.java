package com.warrantrack.validation;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;

class SriLankaPhoneValidatorTest {

    @Test
    void validatesAndFormatsLocalMobileNumbers() {
        assertTrue(SriLankaPhoneValidator.isValidPhone("0771234567"));
        assertTrue(SriLankaPhoneValidator.isValidPhone("075 980 8277"));
        assertTrue(SriLankaPhoneValidator.isValidPhone("079-123-4567"));

        assertEquals("+94 77 123 4567", SriLankaPhoneValidator.formatToInternational("0771234567"));
        assertEquals("+94 75 980 8277", SriLankaPhoneValidator.formatToInternational("075 980 8277"));
        assertEquals("+94 79 123 4567", SriLankaPhoneValidator.formatToInternational("079-123-4567"));
    }

    @Test
    void validatesAndFormatsInternationalAndLandlineNumbers() {
        assertTrue(SriLankaPhoneValidator.isValidPhone("+94 75 980 8277"));
        assertTrue(SriLankaPhoneValidator.isValidPhone("+94771234567"));
        assertTrue(SriLankaPhoneValidator.isValidPhone("0094771234567"));
        assertTrue(SriLankaPhoneValidator.isValidPhone("94771234567"));
        assertTrue(SriLankaPhoneValidator.isValidPhone("0112345678"));

        assertEquals("+94 75 980 8277", SriLankaPhoneValidator.formatToInternational("+94759808277"));
        assertEquals("+94 77 123 4567", SriLankaPhoneValidator.formatToInternational("0094771234567"));
        assertEquals("+94 77 123 4567", SriLankaPhoneValidator.formatToInternational("94771234567"));
        assertEquals("+94 11 234 5678", SriLankaPhoneValidator.formatToInternational("0112345678"));
    }

    @Test
    void rejectsNonSriLankanAndExtraLengthNumbers() {
        assertFalse(SriLankaPhoneValidator.isValidPhone("+1 555 000 0000"));
        assertFalse(SriLankaPhoneValidator.isValidPhone("077123456"));
        assertFalse(SriLankaPhoneValidator.isValidPhone("07712345678"));
        assertFalse(SriLankaPhoneValidator.isValidPhone("+94 75 980 82779"));
        assertFalse(SriLankaPhoneValidator.isValidPhone("+940771234567"));
        assertFalse(SriLankaPhoneValidator.isValidPhone("0012345678"));
    }
}

