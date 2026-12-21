package com.warrantrack.util;

import com.warrantrack.model.enums.WarrantyUnit;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.time.LocalDate;

import static org.junit.jupiter.api.Assertions.*;

class DateCalculatorTest {

    @Test
    @DisplayName("calculateExpiryDate handles DAYS inclusively")
    void calculateExpiryDate_Days() {
        LocalDate start = LocalDate.of(2026, 1, 1);
        assertEquals(LocalDate.of(2026, 1, 1), DateCalculator.calculateExpiryDate(start, 1, WarrantyUnit.DAYS));
        assertEquals(LocalDate.of(2026, 1, 30), DateCalculator.calculateExpiryDate(start, 30, WarrantyUnit.DAYS));
    }

    @Test
    @DisplayName("calculateExpiryDate handles MONTHS inclusively")
    void calculateExpiryDate_Months() {
        LocalDate start = LocalDate.of(2026, 1, 15);
        assertEquals(LocalDate.of(2027, 1, 14), DateCalculator.calculateExpiryDate(start, 12, WarrantyUnit.MONTHS));
    }

    @Test
    @DisplayName("calculateExpiryDate handles YEARS inclusively")
    void calculateExpiryDate_Years() {
        LocalDate start = LocalDate.of(2026, 3, 1);
        assertEquals(LocalDate.of(2028, 2, 29), DateCalculator.calculateExpiryDate(start, 2, WarrantyUnit.YEARS));
    }

    @Test
    @DisplayName("isWarrantyValid returns true when today is within [start, expiry] inclusive")
    void isWarrantyValid_InclusiveBounds() {
        LocalDate today = LocalDate.now();
        assertTrue(DateCalculator.isWarrantyValid(today, today));
        assertTrue(DateCalculator.isWarrantyValid(today.minusDays(5), today.plusDays(5)));
    }

    @Test
    @DisplayName("isWarrantyValid returns false when before start or after expiry")
    void isWarrantyValid_OutOfBounds() {
        LocalDate today = LocalDate.now();
        assertFalse(DateCalculator.isWarrantyValid(today.plusDays(1), today.plusDays(10)));
        assertFalse(DateCalculator.isWarrantyValid(today.minusDays(10), today.minusDays(1)));
    }

    @Test
    @DisplayName("isWarrantyValid returns false safely when dates are null")
    void isWarrantyValid_NullDates() {
        LocalDate today = LocalDate.now();
        assertFalse(DateCalculator.isWarrantyValid(null, today));
        assertFalse(DateCalculator.isWarrantyValid(today, null));
        assertFalse(DateCalculator.isWarrantyValid(null, null));
    }
}
