package com.warrantrack.repository;

import com.warrantrack.model.SubscriptionOrder;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.Optional;

public interface SubscriptionOrderRepository extends MongoRepository<SubscriptionOrder, String> {
    Optional<SubscriptionOrder> findByOrderId(String orderId);
}
