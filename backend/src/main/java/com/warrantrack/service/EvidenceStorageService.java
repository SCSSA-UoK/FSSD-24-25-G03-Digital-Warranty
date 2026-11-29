package com.warrantrack.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.warrantrack.exception.BadRequestException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.security.MessageDigest;
import java.time.Duration;
import java.time.Instant;
import java.util.HexFormat;
import java.util.UUID;

/**
 * Stores claim evidence images in Cloudinary when configured, with automatic
 * fallback to local filesystem storage for local development.
 */
@Service
public class EvidenceStorageService {

    private static final Logger log = LoggerFactory.getLogger(EvidenceStorageService.class);

    @Value("${app.cloudinary.url:}")
    private String cloudinaryUrl;

    @Value("${app.cloudinary.cloud-name:}")
    private String cloudName;

    @Value("${app.cloudinary.api-key:}")
    private String apiKey;

    @Value("${app.cloudinary.api-secret:}")
    private String apiSecret;

    @Value("${app.cloudinary.folder:warrantrack/evidence}")
    private String folder;

    private final ObjectMapper objectMapper;
    private final HttpClient httpClient;

    public EvidenceStorageService(ObjectMapper objectMapper) {
        this.objectMapper = objectMapper;
        this.httpClient = HttpClient.newBuilder()
                .connectTimeout(Duration.ofSeconds(15))
                .build();
    }

    public record StoredEvidence(String url, String filename, String provider) {}

    public StoredEvidence storeEvidence(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new BadRequestException("Uploaded evidence file cannot be empty");
        }

        CloudinaryCredentials creds = resolveCredentials();
        if (creds != null) {
            return uploadToCloudinary(file, creds);
        }

        log.debug("Cloudinary is not configured; storing evidence locally.");
        return storeLocally(file);
    }

    private CloudinaryCredentials resolveCredentials() {
        if (cloudinaryUrl != null && cloudinaryUrl.startsWith("cloudinary://")) {
            try {
                URI uri = URI.create(cloudinaryUrl.trim());
                String userInfo = uri.getUserInfo();
                String host = uri.getHost();
                if (userInfo != null && userInfo.contains(":") && host != null && !host.isBlank()) {
                    String[] parts = userInfo.split(":", 2);
                    if (!parts[0].isBlank() && !parts[1].isBlank()) {
                        return new CloudinaryCredentials(host, parts[0], parts[1]);
                    }
                }
            } catch (Exception e) {
                log.warn("Invalid CLOUDINARY_URL format; falling back to individual properties.");
            }
        }

        if (cloudName != null && !cloudName.isBlank()
                && apiKey != null && !apiKey.isBlank()
                && apiSecret != null && !apiSecret.isBlank()) {
            return new CloudinaryCredentials(cloudName.trim(), apiKey.trim(), apiSecret.trim());
        }
        return null;
    }

    private StoredEvidence uploadToCloudinary(MultipartFile file, CloudinaryCredentials creds) {
        try {
            long timestamp = Instant.now().getEpochSecond();
            String targetFolder = (folder != null && !folder.isBlank()) ? folder.trim() : "warrantrack/evidence";
            String toSign = "folder=" + targetFolder + "&timestamp=" + timestamp + creds.apiSecret();
            String signature = sha1Hex(toSign);

            String boundary = "----WarranTrackBoundary" + UUID.randomUUID().toString().replace("-", "");
            String originalFilename = file.getOriginalFilename() != null ? file.getOriginalFilename() : "evidence.jpg";
            String contentType = file.getContentType() != null ? file.getContentType() : "application/octet-stream";

            byte[] body = buildMultipartBody(boundary, creds.apiKey(), targetFolder, timestamp, signature,
                    originalFilename, contentType, file.getBytes());

            String endpoint = "https://api.cloudinary.com/v1_1/" + creds.cloudName() + "/image/upload";
            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create(endpoint))
                    .header("Content-Type", "multipart/form-data; boundary=" + boundary)
                    .timeout(Duration.ofSeconds(30))
                    .POST(HttpRequest.BodyPublishers.ofByteArray(body))
                    .build();

            HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() < 200 || response.statusCode() >= 300) {
                log.error("Cloudinary upload failed ({}): {}", response.statusCode(), response.body());
                throw new RuntimeException("Cloudinary upload failed with status " + response.statusCode());
            }

            JsonNode json = objectMapper.readTree(response.body());
            String secureUrl = json.path("secure_url").asText("");
            String publicId = json.path("public_id").asText(originalFilename);
            if (secureUrl.isBlank()) {
                throw new RuntimeException("Cloudinary did not return a secure_url");
            }

            return new StoredEvidence(secureUrl, publicId, "cloudinary");
        } catch (BadRequestException e) {
            throw e;
        } catch (Exception e) {
            throw new RuntimeException("Failed to upload evidence to Cloudinary: " + e.getMessage(), e);
        }
    }

    private StoredEvidence storeLocally(MultipartFile file) {
        String originalFilename = file.getOriginalFilename() != null ? file.getOriginalFilename() : "evidence.jpg";
        String extension = "";
        int dotIndex = originalFilename.lastIndexOf('.');
        if (dotIndex >= 0) {
            extension = originalFilename.substring(dotIndex);
        }

        String storedFilename = UUID.randomUUID() + extension;
        Path uploadDir = Paths.get("uploads", "evidence");
        if (!Files.exists(uploadDir) && Files.exists(Paths.get("backend", "uploads", "evidence"))) {
            uploadDir = Paths.get("backend", "uploads", "evidence");
        } else if (!Files.exists(uploadDir) && Files.exists(Paths.get("backend"))) {
            uploadDir = Paths.get("backend", "uploads", "evidence");
        }

        try {
            if (!Files.exists(uploadDir)) {
                Files.createDirectories(uploadDir);
            }
            Path targetPath = uploadDir.resolve(storedFilename);
            Files.copy(file.getInputStream(), targetPath, StandardCopyOption.REPLACE_EXISTING);

            String fileUrl = "/api/public/uploads/evidence/" + storedFilename;
            return new StoredEvidence(fileUrl, storedFilename, "local");
        } catch (IOException e) {
            throw new RuntimeException("Failed to save uploaded evidence: " + e.getMessage(), e);
        }
    }

    private byte[] buildMultipartBody(
            String boundary,
            String apiKey,
            String targetFolder,
            long timestamp,
            String signature,
            String filename,
            String contentType,
            byte[] fileBytes) throws IOException {
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        writeFormField(out, boundary, "api_key", apiKey);
        writeFormField(out, boundary, "folder", targetFolder);
        writeFormField(out, boundary, "timestamp", String.valueOf(timestamp));
        writeFormField(out, boundary, "signature", signature);

        out.write(("--" + boundary + "\r\n").getBytes(StandardCharsets.UTF_8));
        out.write(("Content-Disposition: form-data; name=\"file\"; filename=\"" + filename.replace("\"", "_") + "\"\r\n")
                .getBytes(StandardCharsets.UTF_8));
        out.write(("Content-Type: " + contentType + "\r\n\r\n").getBytes(StandardCharsets.UTF_8));
        out.write(fileBytes);
        out.write("\r\n".getBytes(StandardCharsets.UTF_8));
        out.write(("--" + boundary + "--\r\n").getBytes(StandardCharsets.UTF_8));
        return out.toByteArray();
    }

    private void writeFormField(ByteArrayOutputStream out, String boundary, String name, String value) throws IOException {
        out.write(("--" + boundary + "\r\n").getBytes(StandardCharsets.UTF_8));
        out.write(("Content-Disposition: form-data; name=\"" + name + "\"\r\n\r\n").getBytes(StandardCharsets.UTF_8));
        out.write(value.getBytes(StandardCharsets.UTF_8));
        out.write("\r\n".getBytes(StandardCharsets.UTF_8));
    }

    private String sha1Hex(String input) throws Exception {
        MessageDigest md = MessageDigest.getInstance("SHA-1");
        byte[] digest = md.digest(input.getBytes(StandardCharsets.UTF_8));
        return HexFormat.of().formatHex(digest);
    }

    private record CloudinaryCredentials(String cloudName, String apiKey, String apiSecret) {}
}
