package com.warrantrack.service;

import com.warrantrack.dto.billing.BillItemRequest;
import com.warrantrack.dto.billing.BillRequest;
import com.warrantrack.dto.billing.BillResponse;
import com.warrantrack.exception.BadRequestException;
import com.warrantrack.model.*;
import com.warrantrack.model.enums.LinkingStatus;
import com.warrantrack.model.enums.PaymentMethod;
import com.warrantrack.model.enums.WarrantyUnit;
import com.warrantrack.repository.*;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class BillingServiceTest {

    @Mock
    private BillRepository billRepository;
    @Mock
    private PurchaseRepository purchaseRepository;
    @Mock
    private WarrantyRepository warrantyRepository;
    @Mock
    private ProductRepository productRepository;
    @Mock
    private UserRepository userRepository;
    @Mock
    private RetailerService retailerService;
    @Mock
    private NotificationService notificationService;
    @Mock
    private AuditService auditService;

    @InjectMocks
    private BillingService billingService;

    private Retailer retailer;
    private Product product;

    @BeforeEach
    void setUp() {
        retailer = Retailer.builder()
                .id("ret-1")
                .userId("ret-user-1")
                .businessName("Apex Electronics")
                .contactEmail("sales@apex.com")
                .build();

        product = Product.builder()
                .id("prod-1")
                .retailerId("ret-1")
                .name("Smart TV")
                .brand("Sony")
                .model("KD-55")
                .category("Televisions")
                .price(500.0)
                .stockQuantity(5)
                .hasWarranty(true)
                .warrantyDuration(12)
                .warrantyUnit(WarrantyUnit.MONTHS)
                .warrantyTerms("1 Year Warranty")
                .build();
    }

    @Test
    @DisplayName("createBill throws BadRequestException when items list is empty")
    void createBill_EmptyItems_Throws() {
        when(retailerService.getApprovedRetailerByUserId("ret-user-1")).thenReturn(retailer);
        BillRequest request = new BillRequest();
        request.setItems(List.of());

        assertThrows(BadRequestException.class, () -> billingService.createBill("ret-user-1", request));
    }

    @Test
    @DisplayName("createBill throws BadRequestException when requested quantity exceeds stock")
    void createBill_InsufficientStock_Throws() {
        when(retailerService.getApprovedRetailerByUserId("ret-user-1")).thenReturn(retailer);
        when(productRepository.findById("prod-1")).thenReturn(Optional.of(product));

        BillItemRequest item = new BillItemRequest();
        item.setProductId("prod-1");
        item.setProductName("Smart TV");
        item.setQuantity(10);
        item.setUnitPrice(500.0);

        BillRequest request = new BillRequest();
        request.setItems(List.of(item));

        assertThrows(BadRequestException.class, () -> billingService.createBill("ret-user-1", request));
    }

    @Test
    @DisplayName("createBill throws BadRequestException when warranty item is missing serial number")
    void createBill_MissingSerial_Throws() {
        when(retailerService.getApprovedRetailerByUserId("ret-user-1")).thenReturn(retailer);
        when(productRepository.findById("prod-1")).thenReturn(Optional.of(product));

        BillItemRequest item = new BillItemRequest();
        item.setProductId("prod-1");
        item.setProductName("Smart TV");
        item.setQuantity(1);
        item.setUnitPrice(500.0);
        item.setHasWarranty(true);

        BillRequest request = new BillRequest();
        request.setItems(List.of(item));

        assertThrows(BadRequestException.class, () -> billingService.createBill("ret-user-1", request));
    }

    @Test
    @DisplayName("createBill creates purchase, warranty, bill, and deducts stock for verified customer")
    void createBill_Success() {
        User customer = User.builder()
                .id("cust-1")
                .email("alice@example.com")
                .emailVerified(true)
                .build();

        when(retailerService.getApprovedRetailerByUserId("ret-user-1")).thenReturn(retailer);
        when(userRepository.findByEmailNormalized("alice@example.com")).thenReturn(Optional.of(customer));
        when(productRepository.findById("prod-1")).thenReturn(Optional.of(product));
        when(purchaseRepository.existsBySerialNumberIgnoreCase("SN-TV-01")).thenReturn(false);
        when(purchaseRepository.save(any(Purchase.class))).thenAnswer(inv -> {
            Purchase p = inv.getArgument(0);
            p.setId("pur-1");
            return p;
        });
        when(warrantyRepository.save(any(Warranty.class))).thenAnswer(inv -> {
            Warranty w = inv.getArgument(0);
            w.setId("w-1");
            return w;
        });
        when(billRepository.save(any(Bill.class))).thenAnswer(inv -> {
            Bill b = inv.getArgument(0);
            b.setId("bill-1");
            return b;
        });

        BillItemRequest item = new BillItemRequest();
        item.setProductId("prod-1");
        item.setProductName("Smart TV");
        item.setQuantity(1);
        item.setUnitPrice(500.0);
        item.setHasWarranty(true);
        item.setSerialNumbers(List.of("SN-TV-01"));

        BillRequest request = new BillRequest();
        request.setCustomerName("Alice");
        request.setCustomerEmail("alice@example.com");
        request.setPaymentMethod(PaymentMethod.CARD);
        request.setItems(List.of(item));

        BillResponse response = billingService.createBill("ret-user-1", request);

        assertEquals(500.0, response.getSubtotal());
        assertEquals(500.0, response.getGrandTotal());
        assertEquals(1, response.getItems().size());
        assertEquals("w-1", response.getItems().get(0).getWarrantyId());
        assertEquals(4, product.getStockQuantity());
        verify(warrantyRepository).save(any(Warranty.class));
        verify(billRepository).save(any(Bill.class));
        verify(notificationService).sendNotification(eq("cust-1"), any(), anyString(), eq("w-1"), eq("Warranty"));
    }
}
