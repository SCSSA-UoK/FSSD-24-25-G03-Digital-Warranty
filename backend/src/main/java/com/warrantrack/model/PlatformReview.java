package com.warrantrack.model;

import com.warrantrack.model.enums.Role;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.annotation.Id;
import org.springframework.data.annotation.LastModifiedDate;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.Instant;

@Document(collection = "platformReviews")
public class PlatformReview {

    @Id
    private String id;

    @Indexed(unique = true)
    private String userId;

    private String authorName;

    private Role authorRole;

    private String authorRoleLabel;

    private String authorProfilePictureUrl;

    private int rating;

    private String comment;

    @CreatedDate
    private Instant createdAt;

    @LastModifiedDate
    private Instant updatedAt;

    public PlatformReview() {
    }

    public PlatformReview(String id, String userId, String authorName, Role authorRole, String authorRoleLabel,
                          String authorProfilePictureUrl, int rating, String comment, Instant createdAt, Instant updatedAt) {
        this.id = id;
        this.userId = userId;
        this.authorName = authorName;
        this.authorRole = authorRole;
        this.authorRoleLabel = authorRoleLabel;
        this.authorProfilePictureUrl = authorProfilePictureUrl;
        this.rating = rating;
        this.comment = comment;
        this.createdAt = createdAt;
        this.updatedAt = updatedAt;
    }

    public String getId() {
        return id;
    }

    public void setId(String id) {
        this.id = id;
    }

    public String getUserId() {
        return userId;
    }

    public void setUserId(String userId) {
        this.userId = userId;
    }

    public String getAuthorName() {
        return authorName;
    }

    public void setAuthorName(String authorName) {
        this.authorName = authorName;
    }

    public Role getAuthorRole() {
        return authorRole;
    }

    public void setAuthorRole(Role authorRole) {
        this.authorRole = authorRole;
    }

    public String getAuthorRoleLabel() {
        return authorRoleLabel;
    }

    public void setAuthorRoleLabel(String authorRoleLabel) {
        this.authorRoleLabel = authorRoleLabel;
    }

    public String getAuthorProfilePictureUrl() {
        return authorProfilePictureUrl;
    }

    public void setAuthorProfilePictureUrl(String authorProfilePictureUrl) {
        this.authorProfilePictureUrl = authorProfilePictureUrl;
    }

    public int getRating() {
        return rating;
    }

    public void setRating(int rating) {
        this.rating = rating;
    }

    public String getComment() {
        return comment;
    }

    public void setComment(String comment) {
        this.comment = comment;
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
