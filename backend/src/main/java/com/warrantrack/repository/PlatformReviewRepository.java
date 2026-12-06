package com.warrantrack.repository;

import com.warrantrack.model.PlatformReview;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface PlatformReviewRepository extends MongoRepository<PlatformReview, String> {

    Optional<PlatformReview> findByUserId(String userId);

    List<PlatformReview> findAllByOrderByUpdatedAtDesc();
}
