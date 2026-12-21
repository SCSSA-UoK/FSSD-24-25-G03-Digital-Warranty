package com.warrantrack.controller;

import com.warrantrack.dto.ApiResponse;
import com.warrantrack.dto.retailer.CustomerLookupResponse;
import com.warrantrack.dto.retailer.RetailerProfileUpdateRequest;
import com.warrantrack.dto.retailer.RetailerResponse;
import com.warrantrack.security.UserPrincipal;
import com.warrantrack.service.EvidenceStorageService;
import com.warrantrack.service.RetailerService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

@RestController
@RequestMapping("/api/retailer")
@PreAuthorize("hasRole('RETAILER')")
public class RetailerController {

    private final RetailerService retailerService;
    private final EvidenceStorageService evidenceStorageService;

    public RetailerController(RetailerService retailerService, EvidenceStorageService evidenceStorageService) {
        this.retailerService = retailerService;
        this.evidenceStorageService = evidenceStorageService;
    }

    @GetMapping("/profile")
    public ResponseEntity<ApiResponse<RetailerResponse>> getProfile(@AuthenticationPrincipal UserPrincipal principal) {
        return ResponseEntity.ok(ApiResponse.success(retailerService.getProfile(principal.getId())));
    }

    @PutMapping("/profile")
    public ResponseEntity<ApiResponse<RetailerResponse>> updateProfile(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody RetailerProfileUpdateRequest updateRequest) {
        return ResponseEntity.ok(ApiResponse.success("Profile updated successfully",
                retailerService.updateProfile(principal.getId(), updateRequest)));
    }

    @PostMapping("/profile/picture")
    public ResponseEntity<ApiResponse<RetailerResponse>> uploadProfilePicture(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam("file") MultipartFile file) {
        EvidenceStorageService.StoredEvidence stored = evidenceStorageService.storeProfilePicture(file);
        return ResponseEntity.ok(ApiResponse.success("Profile picture updated successfully",
                retailerService.updateProfilePicture(principal.getId(), stored.url())));
    }

    @DeleteMapping("/profile/picture")
    public ResponseEntity<ApiResponse<RetailerResponse>> removeProfilePicture(
            @AuthenticationPrincipal UserPrincipal principal) {
        return ResponseEntity.ok(ApiResponse.success("Profile picture removed successfully",
                retailerService.removeProfilePicture(principal.getId())));
    }

    @GetMapping("/customers/lookup")
    public ResponseEntity<ApiResponse<List<CustomerLookupResponse>>> lookupCustomers(
            @AuthenticationPrincipal UserPrincipal principal,
            @RequestParam(required = false) String query) {
        return ResponseEntity.ok(ApiResponse.success("Customer lookup completed successfully",
                retailerService.lookupCustomers(principal.getId(), query)));
    }
}

