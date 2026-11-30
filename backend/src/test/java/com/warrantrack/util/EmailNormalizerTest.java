package com.warrantrack.util;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;

class EmailNormalizerTest {

    @Test
    @DisplayName("normalize returns null when input is null")
    void normalize_Null() {
        assertNull(EmailNormalizer.normalize(null));
    }

    @Test
    @DisplayName("normalize trims whitespace and lowercases email")
    void normalize_TrimsAndLowercases() {
        assertEquals("user@example.com", EmailNormalizer.normalize("  User@Example.COM  "));
        assertEquals("", EmailNormalizer.normalize("   "));
    }
}
