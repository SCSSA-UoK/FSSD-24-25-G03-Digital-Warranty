package com.warrantrack.controller;

import com.warrantrack.dto.ApiResponse;
import com.warrantrack.dto.warranty.PublicWarrantyResponse;
import com.warrantrack.service.WarrantyService;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;

@RestController
@RequestMapping("/api/public")
public class PublicController {

    private final WarrantyService warrantyService;

    public PublicController(WarrantyService warrantyService) {
        this.warrantyService = warrantyService;
    }

    @GetMapping("/warranties/verify/{qrToken}")
    public ResponseEntity<ApiResponse<PublicWarrantyResponse>> verifyWarrantyPublicly(@PathVariable String qrToken) {
        PublicWarrantyResponse response = warrantyService.verifyPublicWarranty(qrToken);
        return ResponseEntity.ok(ApiResponse.success("Warranty verified", response));
    }

    @GetMapping("/uploads/evidence/{filename:.+}")
    public ResponseEntity<Resource> getEvidenceFile(@PathVariable String filename) {
        return serveUploadedFile("evidence", filename);
    }

    @GetMapping("/uploads/avatars/{filename:.+}")
    public ResponseEntity<Resource> getAvatarFile(@PathVariable String filename) {
        return serveUploadedFile("avatars", filename);
    }

    private ResponseEntity<Resource> serveUploadedFile(String subfolder, String filename) {
        Path baseDir = Paths.get("uploads", subfolder).toAbsolutePath().normalize();
        Path filePath = baseDir.resolve(filename).normalize();
        if (!filePath.startsWith(baseDir) || !Files.exists(filePath)) {
            Path altBaseDir = Paths.get("backend", "uploads", subfolder).toAbsolutePath().normalize();
            filePath = altBaseDir.resolve(filename).normalize();
            if (!filePath.startsWith(altBaseDir) || !Files.exists(filePath)) {
                return ResponseEntity.notFound().build();
            }
        }
        Resource resource = new FileSystemResource(filePath);
        String lower = filename.toLowerCase();
        String contentType;
        boolean safeInlineImage = true;
        if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) {
            contentType = "image/jpeg";
        } else if (lower.endsWith(".png")) {
            contentType = "image/png";
        } else if (lower.endsWith(".webp")) {
            contentType = "image/webp";
        } else if (lower.endsWith(".gif")) {
            contentType = "image/gif";
        } else {
            contentType = "application/octet-stream";
            safeInlineImage = false;
        }

        ResponseEntity.BodyBuilder responseBuilder = ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(contentType))
                .header("X-Content-Type-Options", "nosniff")
                .header(HttpHeaders.CACHE_CONTROL, "public, max-age=86400");

        if (!safeInlineImage) {
            responseBuilder.header(HttpHeaders.CONTENT_DISPOSITION, "attachment");
        }

        return responseBuilder.body(resource);
    }
}


