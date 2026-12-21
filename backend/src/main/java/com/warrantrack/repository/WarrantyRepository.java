package com.warrantrack.repository;

import com.warrantrack.model.Warranty;
import com.warrantrack.model.enums.WarrantyStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

@Repository
public interface WarrantyRepository extends MongoRepository<Warranty, String> {

    Page<Warranty> findByCustomerId(String customerId, Pageable pageable);

    long countByCustomerId(String customerId);

    Optional<Warranty> findByPurchaseId(String purchaseId);

    List<Warranty> findByPurchaseIdIn(Collection<String> purchaseIds);

    Page<Warranty> findByRetailerId(String retailerId, Pageable pageable);

    Optional<Warranty> findByQrToken(String qrToken);

    boolean existsByPurchaseId(String purchaseId);

    long countByRetailerId(String retailerId);

    long countByCustomerIdAndRetailerId(String customerId, String retailerId);

    List<Warranty> findByExpiryDateBetweenAndCustomerIdIsNotNull(java.time.LocalDate startDate, java.time.LocalDate endDate);

    List<Warranty> findByStatusAndExpiryDateAndCustomerIdIsNotNull(WarrantyStatus status, LocalDate expiryDate);

    List<Warranty> findByStatusAndExpiryDateBefore(WarrantyStatus status, LocalDate date);
}
