package com.warrantrack.service;

import com.warrantrack.exception.BadRequestException;
import com.warrantrack.exception.UnauthorizedException;
import com.warrantrack.model.Retailer;
import com.warrantrack.model.SubscriptionOrder;
import com.warrantrack.model.enums.SubscriptionTier;
import com.warrantrack.repository.BillRepository;
import com.warrantrack.repository.ProductRepository;
import com.warrantrack.repository.RetailerRepository;
import com.warrantrack.repository.SubscriptionOrderRepository;
import com.warrantrack.repository.WarrantyRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.util.ReflectionTestUtils;

import java.time.Instant;
import java.util.Map;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class SubscriptionServiceTest {

    @Mock
    private RetailerService retailerService;
    @Mock
    private RetailerRepository retailerRepository;
    @Mock
    private BillRepository billRepository;
    @Mock
    private ProductRepository productRepository;
    @Mock
    private WarrantyRepository warrantyRepository;
    @Mock
    private SubscriptionOrderRepository subscriptionOrderRepository;
    @Mock
    private AuditService auditService;

    private SubscriptionService subscriptionService;

    private static final String MERCHANT_ID = "1229999";
    private static final String MERCHANT_SECRET = "test-merchant-secret-value";

    @BeforeEach
    void setUp() {
        subscriptionService = new SubscriptionService(
                retailerService,
                retailerRepository,
                billRepository,
                productRepository,
                warrantyRepository,
                subscriptionOrderRepository,
                auditService);

        ReflectionTestUtils.setField(subscriptionService, "payHereMerchantId", MERCHANT_ID);
        ReflectionTestUtils.setField(subscriptionService, "payHereMerchantSecret", MERCHANT_SECRET);
        ReflectionTestUtils.setField(subscriptionService, "payHereSandbox", true);
        ReflectionTestUtils.setField(subscriptionService, "frontendUrl", "http://localhost:5173");
        ReflectionTestUtils.setField(subscriptionService, "payHereNotifyUrl", "https://demo.ngrok-free.app/api/public/payhere/notify");
    }

    @Test
    @SuppressWarnings("unchecked")
    void upgradePlan_whenPayHereConfigured_createsPendingOrderAndCheckoutFields() {
        Retailer retailer = new Retailer();
        retailer.setId("ret-1");
        retailer.setBusinessName("Lanka Tech");
        retailer.setContactEmail("owner@lankatech.lk");
        retailer.setContactPhone("+94771234567");
        retailer.setAddress("Colombo 03");
        when(retailerService.getRetailerByUserId("user-1")).thenReturn(retailer);

        Map<String, Object> result = subscriptionService.upgradePlan("user-1", SubscriptionTier.PRO);

        assertEquals("PAYHERE_CHECKOUT", result.get("mode"));
        assertEquals("https://sandbox.payhere.lk/pay/checkout", result.get("checkoutUrl"));

        Map<String, String> fields = (Map<String, String>) result.get("fields");
        assertNotNull(fields);
        assertEquals(MERCHANT_ID, fields.get("merchant_id"));
        assertEquals("5500.00", fields.get("amount"));
        assertEquals("LKR", fields.get("currency"));
        assertEquals("https://demo.ngrok-free.app/api/public/payhere/notify", fields.get("notify_url"));
        assertNotNull(fields.get("hash"));
        assertFalse(fields.get("hash").isBlank());

        ArgumentCaptor<SubscriptionOrder> orderCaptor = ArgumentCaptor.forClass(SubscriptionOrder.class);
        verify(subscriptionOrderRepository).save(orderCaptor.capture());
        SubscriptionOrder savedOrder = orderCaptor.getValue();
        assertEquals(fields.get("order_id"), savedOrder.getOrderId());
        assertEquals("ret-1", savedOrder.getRetailerId());
        assertEquals("user-1", savedOrder.getUserId());
        assertEquals(SubscriptionTier.PRO, savedOrder.getTargetTier());
        assertEquals(5500.0, savedOrder.getAmountLkr());
        assertEquals("PENDING", savedOrder.getStatus());
    }

    @Test
    void handlePayHereNotification_validPaidIpn_activatesRetailerPlan() {
        SubscriptionOrder order = new SubscriptionOrder();
        order.setOrderId("WT-SUB-ABC1234567");
        order.setRetailerId("ret-1");
        order.setUserId("user-1");
        order.setTargetTier(SubscriptionTier.PRO);
        order.setAmountLkr(5500.0);
        order.setCurrency("LKR");
        order.setStatus("PENDING");

        Retailer retailer = new Retailer();
        retailer.setId("ret-1");
        retailer.setContactEmail("owner@lankatech.lk");
        retailer.setSubscriptionTier(SubscriptionTier.STARTER);

        when(subscriptionOrderRepository.findByOrderId("WT-SUB-ABC1234567")).thenReturn(Optional.of(order));
        when(retailerRepository.findById("ret-1")).thenReturn(Optional.of(retailer));

        String validSig = subscriptionService.generatePayHereIpnSignature(
                MERCHANT_ID, "WT-SUB-ABC1234567", "5500.00", "LKR", "2", MERCHANT_SECRET);

        subscriptionService.handlePayHereNotification(
                MERCHANT_ID, "WT-SUB-ABC1234567", "5500.00", "LKR", "2", validSig,
                "PH-998877", "VISA", "Successfully received");

        assertEquals("PAID", order.getStatus());
        assertEquals("PH-998877", order.getPayHerePaymentId());
        assertEquals("VISA", order.getPayHereMethod());
        assertEquals(SubscriptionTier.PRO, retailer.getSubscriptionTier());
        assertNotNull(retailer.getSubscriptionExpiresAt());
        assertTrue(retailer.getSubscriptionExpiresAt().isAfter(Instant.now()));

        verify(subscriptionOrderRepository).save(order);
        verify(retailerRepository).save(retailer);
        verify(auditService).logAction(
                eq("user-1"), eq("owner@lankatech.lk"), eq("SUBSCRIPTION_PAYMENT_COMPLETED"),
                eq("Retailer"), eq("ret-1"), contains("PH-998877"));
    }

    @Test
    void handlePayHereNotification_invalidSignature_throwsUnauthorized() {
        assertThrows(UnauthorizedException.class, () ->
                subscriptionService.handlePayHereNotification(
                        MERCHANT_ID, "WT-SUB-ABC1234567", "5500.00", "LKR", "2", "DEADBEEF",
                        "PH-1", "VISA", "Fake"));

        verify(subscriptionOrderRepository, never()).save(any());
        verify(retailerRepository, never()).save(any());
    }

    @Test
    void handlePayHereNotification_tamperedAmount_throwsBadRequest() {
        SubscriptionOrder order = new SubscriptionOrder();
        order.setOrderId("WT-SUB-ABC1234567");
        order.setRetailerId("ret-1");
        order.setTargetTier(SubscriptionTier.PRO);
        order.setAmountLkr(5500.0);
        order.setStatus("PENDING");

        when(subscriptionOrderRepository.findByOrderId("WT-SUB-ABC1234567")).thenReturn(Optional.of(order));

        String sigForWrongAmount = subscriptionService.generatePayHereIpnSignature(
                MERCHANT_ID, "WT-SUB-ABC1234567", "100.00", "LKR", "2", MERCHANT_SECRET);

        assertThrows(BadRequestException.class, () ->
                subscriptionService.handlePayHereNotification(
                        MERCHANT_ID, "WT-SUB-ABC1234567", "100.00", "LKR", "2", sigForWrongAmount,
                        "PH-2", "VISA", "Underpaid"));

        verify(retailerRepository, never()).save(any());
    }

    @Test
    void handlePayHereNotification_duplicatePaidCallback_isIdempotent() {
        SubscriptionOrder order = new SubscriptionOrder();
        order.setOrderId("WT-SUB-ABC1234567");
        order.setRetailerId("ret-1");
        order.setTargetTier(SubscriptionTier.PRO);
        order.setAmountLkr(5500.0);
        order.setStatus("PAID");

        when(subscriptionOrderRepository.findByOrderId("WT-SUB-ABC1234567")).thenReturn(Optional.of(order));

        String validSig = subscriptionService.generatePayHereIpnSignature(
                MERCHANT_ID, "WT-SUB-ABC1234567", "5500.00", "LKR", "2", MERCHANT_SECRET);

        subscriptionService.handlePayHereNotification(
                MERCHANT_ID, "WT-SUB-ABC1234567", "5500.00", "LKR", "2", validSig,
                "PH-998877", "VISA", "Duplicate");

        verify(subscriptionOrderRepository, never()).save(any());
        verify(retailerRepository, never()).save(any());
    }

    @Test
    void handlePayHereNotification_chargeback_revertsRetailerToStarter() {
        SubscriptionOrder order = new SubscriptionOrder();
        order.setOrderId("WT-SUB-ABC1234567");
        order.setRetailerId("ret-1");
        order.setUserId("user-1");
        order.setTargetTier(SubscriptionTier.PRO);
        order.setAmountLkr(5500.0);
        order.setStatus("PAID");

        Retailer retailer = new Retailer();
        retailer.setId("ret-1");
        retailer.setContactEmail("owner@lankatech.lk");
        retailer.setSubscriptionTier(SubscriptionTier.PRO);
        retailer.setSubscriptionExpiresAt(Instant.now().plusSeconds(86400));

        when(subscriptionOrderRepository.findByOrderId("WT-SUB-ABC1234567")).thenReturn(Optional.of(order));
        when(retailerRepository.findById("ret-1")).thenReturn(Optional.of(retailer));

        String validSig = subscriptionService.generatePayHereIpnSignature(
                MERCHANT_ID, "WT-SUB-ABC1234567", "5500.00", "LKR", "-3", MERCHANT_SECRET);

        subscriptionService.handlePayHereNotification(
                MERCHANT_ID, "WT-SUB-ABC1234567", "5500.00", "LKR", "-3", validSig,
                "PH-998877", "VISA", "Chargedback");

        assertEquals("CHARGEDBACK", order.getStatus());
        assertEquals(SubscriptionTier.STARTER, retailer.getSubscriptionTier());
        assertNull(retailer.getSubscriptionExpiresAt());
        verify(retailerRepository).save(retailer);
    }
}
