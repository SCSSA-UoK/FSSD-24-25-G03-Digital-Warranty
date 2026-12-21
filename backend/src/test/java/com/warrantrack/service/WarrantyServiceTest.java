package com.warrantrack.service;

import com.warrantrack.dto.PagedResponse;
import com.warrantrack.dto.warranty.PublicWarrantyResponse;
import com.warrantrack.dto.warranty.WarrantyResponse;
import com.warrantrack.exception.ResourceNotFoundException;
import com.warrantrack.model.Product;
import com.warrantrack.model.Purchase;
import com.warrantrack.model.Retailer;
import com.warrantrack.model.Warranty;
import com.warrantrack.model.enums.WarrantyStatus;
import com.warrantrack.model.enums.WarrantyUnit;
import com.warrantrack.repository.ProductRepository;
import com.warrantrack.repository.PurchaseRepository;
import com.warrantrack.repository.RetailerRepository;
import com.warrantrack.repository.WarrantyRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class WarrantyServiceTest {

    @Mock
    private WarrantyRepository warrantyRepository;
    @Mock
    private ProductRepository productRepository;
    @Mock
    private RetailerRepository retailerRepository;
    @Mock
    private PurchaseRepository purchaseRepository;

    @InjectMocks
    private WarrantyService warrantyService;

    private Warranty activeWarranty;
    private Product product;
    private Retailer retailer;
    private Purchase purchase;

    @BeforeEach
    void setUp() {
        activeWarranty = Warranty.builder()
                .id("w-1")
                .purchaseId("pur-1")
                .retailerId("ret-1")
                .customerId("cust-1")
                .productId("prod-1")
                .productName("Smart TV")
                .serialNumber("SN-1001")
                .startDate(LocalDate.now().minusDays(10))
                .expiryDate(LocalDate.now().plusDays(100))
                .status(WarrantyStatus.ACTIVE)
                .termsSnapshot("Standard terms")
                .warrantyDurationSnapshot(12)
                .warrantyUnitSnapshot(WarrantyUnit.MONTHS)
                .qrToken("qr-valid-1")
                .createdAt(Instant.now())
                .build();

        product = Product.builder()
                .id("prod-1")
                .name("Smart TV")
                .brand("Sony")
                .model("KD-55")
                .build();

        retailer = Retailer.builder()
                .id("ret-1")
                .businessName("Apex Electronics")
                .build();

        purchase = Purchase.builder()
                .id("pur-1")
                .invoiceNumber("INV-2026-001")
                .serialNumber("SN-1001")
                .build();
    }

    @Test
    @DisplayName("verifyPublicWarranty returns VERIFIED_ACTIVE for valid active warranty")
    void verifyPublicWarranty_Active() {
        when(warrantyRepository.findByQrToken("qr-valid-1")).thenReturn(Optional.of(activeWarranty));
        when(productRepository.findById("prod-1")).thenReturn(Optional.of(product));
        when(retailerRepository.findById("ret-1")).thenReturn(Optional.of(retailer));
        when(purchaseRepository.findById("pur-1")).thenReturn(Optional.of(purchase));

        PublicWarrantyResponse response = warrantyService.verifyPublicWarranty("qr-valid-1");

        assertEquals("VERIFIED_ACTIVE", response.getVerificationStatus());
        assertTrue(response.isCurrentlyValid());
        assertEquals(WarrantyStatus.ACTIVE, response.getStatus());
        assertEquals("Sony", response.getProductBrand());
        assertEquals("Apex Electronics", response.getRetailerBusinessName());
        assertEquals("SN-1001", response.getSerialNumber());
    }

    @Test
    @DisplayName("verifyPublicWarranty returns VERIFIED_EXPIRED for expired warranty")
    void verifyPublicWarranty_Expired() {
        activeWarranty.setStartDate(LocalDate.now().minusYears(2));
        activeWarranty.setExpiryDate(LocalDate.now().minusDays(1));

        when(warrantyRepository.findByQrToken("qr-expired")).thenReturn(Optional.of(activeWarranty));
        when(productRepository.findById("prod-1")).thenReturn(Optional.of(product));
        when(retailerRepository.findById("ret-1")).thenReturn(Optional.of(retailer));
        when(purchaseRepository.findById("pur-1")).thenReturn(Optional.of(purchase));

        PublicWarrantyResponse response = warrantyService.verifyPublicWarranty("qr-expired");

        assertEquals("VERIFIED_EXPIRED", response.getVerificationStatus());
        assertFalse(response.isCurrentlyValid());
        assertEquals(WarrantyStatus.EXPIRED, response.getStatus());
    }

    @Test
    @DisplayName("verifyPublicWarranty throws ResourceNotFoundException for unknown token")
    void verifyPublicWarranty_UnknownToken() {
        when(warrantyRepository.findByQrToken("missing")).thenReturn(Optional.empty());
        assertThrows(ResourceNotFoundException.class, () -> warrantyService.verifyPublicWarranty("missing"));
    }

    @Test
    @DisplayName("getCustomerWarranties maps paged warranties and claim eligibility")
    void getCustomerWarranties_ReturnsMappedPage() {
        PageRequest pageable = PageRequest.of(0, 10);
        when(warrantyRepository.findByCustomerId("cust-1", pageable))
                .thenReturn(new PageImpl<>(List.of(activeWarranty), pageable, 1));
        when(productRepository.findAllById(org.mockito.ArgumentMatchers.anyIterable())).thenReturn(List.of(product));
        when(retailerRepository.findAllById(org.mockito.ArgumentMatchers.anyIterable())).thenReturn(List.of(retailer));
        when(purchaseRepository.findAllById(org.mockito.ArgumentMatchers.anyIterable())).thenReturn(List.of(purchase));

        PagedResponse<WarrantyResponse> page = warrantyService.getCustomerWarranties("cust-1", pageable);

        assertEquals(1, page.getTotalElements());
        assertEquals("INV-2026-001", page.getContent().get(0).getInvoiceNumber());
        assertTrue(page.getContent().get(0).isEligibleForClaim());
    }
}
