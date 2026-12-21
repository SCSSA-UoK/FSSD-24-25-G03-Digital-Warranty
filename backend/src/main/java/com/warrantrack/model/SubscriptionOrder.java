package com.warrantrack.model;

import com.warrantrack.model.enums.SubscriptionTier;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.Instant;

@Document(collection = "subscription_orders")
public class SubscriptionOrder {

    @Id
    private String id;

    @Indexed(unique = true)
    private String orderId;

    @Indexed
    private String retailerId;

    private String userId;
    private SubscriptionTier targetTier;
    private double amountLkr;
    private String currency = "LKR";
    private String status = "PENDING";
    private String payHerePaymentId;
    private String payHereMethod;
    private String statusMessage;
    private Instant createdAt;
    private Instant updatedAt;

    public SubscriptionOrder() {
    }

    public String getId() {
        return id;
    }

    public void setId(String id) {
        this.id = id;
    }

    public String getOrderId() {
        return orderId;
    }

    public void setOrderId(String orderId) {
        this.orderId = orderId;
    }

    public String getRetailerId() {
        return retailerId;
    }

    public void setRetailerId(String retailerId) {
        this.retailerId = retailerId;
    }

    public String getUserId() {
        return userId;
    }

    public void setUserId(String userId) {
        this.userId = userId;
    }

    public SubscriptionTier getTargetTier() {
        return targetTier;
    }

    public void setTargetTier(SubscriptionTier targetTier) {
        this.targetTier = targetTier;
    }

    public double getAmountLkr() {
        return amountLkr;
    }

    public void setAmountLkr(double amountLkr) {
        this.amountLkr = amountLkr;
    }

    public String getCurrency() {
        return currency;
    }

    public void setCurrency(String currency) {
        this.currency = currency;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }

    public String getPayHerePaymentId() {
        return payHerePaymentId;
    }

    public void setPayHerePaymentId(String payHerePaymentId) {
        this.payHerePaymentId = payHerePaymentId;
    }

    public String getPayHereMethod() {
        return payHereMethod;
    }

    public void setPayHereMethod(String payHereMethod) {
        this.payHereMethod = payHereMethod;
    }

    public String getStatusMessage() {
        return statusMessage;
    }

    public void setStatusMessage(String statusMessage) {
        this.statusMessage = statusMessage;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(Instant createdAt) {
        this.createdAt = createdAt;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }

    public void setUpdatedAt(Instant updatedAt) {
        this.updatedAt = updatedAt;
    }
}
