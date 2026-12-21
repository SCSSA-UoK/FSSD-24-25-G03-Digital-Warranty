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

    private static final long MAX_EVIDENCE_BYTES = 10L * 1024 * 1024;
    private static final long MAX_AVATAR_BYTES = 5L * 1024 * 1024;
    private static final java.util.Set<String> ALLOWED_IMAGE_CONTENT_TYPES = java.util.Set.of(
            "image/jpeg", "image/jpg", "image/png", "image/webp", "image/gif"
    );
    private static final java.util.Set<String> ALLOWED_IMAGE_EXTENSIONS = java.util.Set.of(
            ".jpg", ".jpeg", ".png", ".webp", ".gif"
    );

    public record StoredEvidence(String url, String filename, String provider) {}

    public StoredEvidence storeEvidence(MultipartFile file) {
        String safeExtension = validateImageUpload(file, MAX_EVIDENCE_BYTES, "Evidence image");

        CloudinaryCredentials creds = resolveCredentials();
        if (creds != null) {
            return uploadToCloudinary(file, creds, resolveEvidenceFolder());
        }

        log.debug("Cloudinary is not configured; storing evidence locally.");
        return storeLocally(file, "evidence", safeExtension);
    }

    public StoredEvidence storeProfilePicture(MultipartFile file) {
        String safeExtension = validateImageUpload(file, MAX_AVATAR_BYTES, "Profile picture");

        CloudinaryCredentials creds = resolveCredentials();
        if (creds != null) {
            return uploadToCloudinary(file, creds, resolveAvatarFolder());
        }

        log.debug("Cloudinary is not configured; storing profile picture locally.");
        return storeLocally(file, "avatars", safeExtension);
    }

    private String validateImageUpload(MultipartFile file, long maxBytes, String label) {
        if (file == null || file.isEmpty()) {
            throw new BadRequestException(label + " cannot be empty.");
        }
        if (file.getSize() > maxBytes) {
            long maxMb = maxBytes / (1024L * 1024L);
            throw new BadRequestException(label + " must be " + maxMb + " MB or smaller.");
        }

        String contentType = file.getContentType() != null ? file.getContentType().toLowerCase().trim() : "";
        String originalName = file.getOriginalFilename() != null ? file.getOriginalFilename().toLowerCase() : "";
        // Strip any directory components before extracting extension
        int slashIdx = Math.max(originalName.lastIndexOf('/'), originalName.lastIndexOf('\\'));
        String baseName = slashIdx >= 0 ? originalName.substring(slashIdx + 1) : originalName;
        String ext = "";
        int dotIdx = baseName.lastIndexOf('.');
        if (dotIdx >= 0) {
            ext = baseName.substring(dotIdx);
        }

        boolean validMime = ALLOWED_IMAGE_CONTENT_TYPES.contains(contentType);
        boolean validExt = ALLOWED_IMAGE_EXTENSIONS.contains(ext);
        if (!validMime || !validExt) {
            throw new BadRequestException("Only JPG, PNG, WebP, or GIF image files are supported.");
        }

        String detectedExt = detectImageExtensionFromMagicBytes(file);
        if (detectedExt == null) {
            throw new BadRequestException("Uploaded file is not a valid JPG, PNG, WebP, or GIF image.");
        }
        return detectedExt;
    }

    private String detectImageExtensionFromMagicBytes(MultipartFile file) {
        try (var in = file.getInputStream()) {
            byte[] header = in.readNBytes(12);
            if (header.length >= 3
                    && (header[0] & 0xFF) == 0xFF
                    && (header[1] & 0xFF) == 0xD8
                    && (header[2] & 0xFF) == 0xFF) {
                return ".jpg";
            }
            if (header.length >= 8
                    && (header[0] & 0xFF) == 0x89
                    && header[1] == 'P' && header[2] == 'N' && header[3] == 'G'
                    && (header[4] & 0xFF) == 0x0D && (header[5] & 0xFF) == 0x0A
                    && (header[6] & 0xFF) == 0x1A && (header[7] & 0xFF) == 0x0A) {
                return ".png";
            }
            if (header.length >= 6
                    && header[0] == 'G' && header[1] == 'I' && header[2] == 'F' && header[3] == '8'
                    && (header[4] == '7' || header[4] == '9') && header[5] == 'a') {
                return ".gif";
            }
            if (header.length >= 12
                    && header[0] == 'R' && header[1] == 'I' && header[2] == 'F' && header[3] == 'F'
                    && header[8] == 'W' && header[9] == 'E' && header[10] == 'B' && header[11] == 'P') {
                return ".webp";
            }
            return null;
        } catch (IOException e) {
            throw new BadRequestException("Unable to read uploaded image file.");
        }
    }

    private String resolveEvidenceFolder() {
        return (folder != null && !folder.isBlank()) ? folder.trim() : "warrantrack/evidence";
    }

    private String resolveAvatarFolder() {
        String base = resolveEvidenceFolder();
        if (base.endsWith("/evidence")) {
            return base.substring(0, base.length() - "/evidence".length()) + "/avatars";
        }
        return "warrantrack/avatars";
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

    private StoredEvidence uploadToCloudinary(MultipartFile file, CloudinaryCredentials creds, String targetFolder) {
        try {
            long timestamp = Instant.now().getEpochSecond();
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

    private StoredEvidence storeLocally(MultipartFile file, String subfolder, String safeExtension) {
        String storedFilename = UUID.randomUUID() + safeExtension;
        Path uploadDir = Paths.get("uploads", subfolder);
        if (!Files.exists(uploadDir) && Files.exists(Paths.get("backend", "uploads", subfolder))) {
            uploadDir = Paths.get("backend", "uploads", subfolder);
        } else if (!Files.exists(uploadDir) && Files.exists(Paths.get("backend"))) {
            uploadDir = Paths.get("backend", "uploads", subfolder);
        }

        try {
            Path normalizedBase = uploadDir.toAbsolutePath().normalize();
            if (!Files.exists(normalizedBase)) {
                Files.createDirectories(normalizedBase);
            }
            Path targetPath = normalizedBase.resolve(storedFilename).normalize();
            if (!targetPath.startsWith(normalizedBase)) {
                throw new BadRequestException("Invalid upload file path.");
            }
            Files.copy(file.getInputStream(), targetPath, StandardCopyOption.REPLACE_EXISTING);

            String fileUrl = "/api/public/uploads/" + subfolder + "/" + storedFilename;
            return new StoredEvidence(fileUrl, storedFilename, "local");
        } catch (IOException e) {
            throw new RuntimeException("Failed to save uploaded file: " + e.getMessage(), e);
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
