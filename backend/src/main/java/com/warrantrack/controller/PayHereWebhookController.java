package com.warrantrack.controller;

import com.warrantrack.service.SubscriptionService;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/public/payhere")
public class PayHereWebhookController {

    private final SubscriptionService subscriptionService;

    public PayHereWebhookController(SubscriptionService subscriptionService) {
        this.subscriptionService = subscriptionService;
    }

    @PostMapping(value = "/notify", consumes = MediaType.APPLICATION_FORM_URLENCODED_VALUE)
    public ResponseEntity<String> handlePayHereNotify(
            @RequestParam("merchant_id") String merchantId,
            @RequestParam("order_id") String orderId,
            @RequestParam("payhere_amount") String payHereAmount,
            @RequestParam("payhere_currency") String payHereCurrency,
            @RequestParam("status_code") String statusCode,
            @RequestParam("md5sig") String md5sig,
            @RequestParam(value = "payment_id", required = false) String paymentId,
            @RequestParam(value = "method", required = false) String method,
            @RequestParam(value = "status_message", required = false) String statusMessage) {
        subscriptionService.handlePayHereNotification(
                merchantId,
                orderId,
                payHereAmount,
                payHereCurrency,
                statusCode,
                md5sig,
                paymentId,
                method,
                statusMessage);
        return ResponseEntity.ok("OK");
    }
}
