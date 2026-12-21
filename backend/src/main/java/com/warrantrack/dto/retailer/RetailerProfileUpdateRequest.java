package com.warrantrack.dto.retailer;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Size;

public class RetailerProfileUpdateRequest {

    @Size(max = 150, message = "Business name cannot exceed 150 characters")
    private String businessName;

    @Email(message = "Invalid contact email format")
    @Size(max = 150, message = "Contact email cannot exceed 150 characters")
    private String contactEmail;

    @Size(max = 30, message = "Contact phone cannot exceed 30 characters")
    private String contactPhone;

    @Size(max = 300, message = "Address cannot exceed 300 characters")
    private String address;

    @Size(max = 1000, message = "Description cannot exceed 1000 characters")
    private String description;

    public String getBusinessName() {
        return businessName;
    }

    public void setBusinessName(String businessName) {
        this.businessName = businessName;
    }

    public String getContactEmail() {
        return contactEmail;
    }

    public void setContactEmail(String contactEmail) {
        this.contactEmail = contactEmail;
    }

    public String getContactPhone() {
        return contactPhone;
    }

    public void setContactPhone(String contactPhone) {
        this.contactPhone = contactPhone;
    }

    public String getAddress() {
        return address;
    }

    public void setAddress(String address) {
        this.address = address;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }
}
