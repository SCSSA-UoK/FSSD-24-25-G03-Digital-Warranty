package com.warrantrack.util;

import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;

class OtpUtilTest {

    @Test
    @DisplayName("generateOtp always returns a 6-digit numeric string")
    void generateOtp_Format() {
        for (int i = 0; i < 50; i++) {
            String otp = OtpUtil.generateOtp();
            assertNotNull(otp);
            assertEquals(6, otp.length());
            assertTrue(otp.matches("\\d{6}"), "Expected 6 digits, got: " + otp);
        }
    }
}
