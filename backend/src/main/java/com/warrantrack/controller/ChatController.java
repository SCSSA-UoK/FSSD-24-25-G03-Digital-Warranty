package com.warrantrack.controller;

import com.warrantrack.dto.ApiResponse;
import com.warrantrack.dto.chat.ChatRequest;
import com.warrantrack.dto.chat.ChatResponse;
import com.warrantrack.exception.BadRequestException;
import com.warrantrack.security.UserPrincipal;
import com.warrantrack.service.ChatbotService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.ArrayDeque;
import java.util.Deque;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

@RestController
@RequestMapping("/api/chat")
public class ChatController {

    private static final int MAX_REQUESTS_PER_MINUTE = 20;
    private static final long WINDOW_MS = 60_000L;

    private final ChatbotService chatbotService;
    private final ConcurrentHashMap<String, Deque<Long>> rateBuckets = new ConcurrentHashMap<>();

    public ChatController(ChatbotService chatbotService) {
        this.chatbotService = chatbotService;
    }

    @PostMapping
    public ResponseEntity<ApiResponse<ChatResponse>> chat(
            @AuthenticationPrincipal UserPrincipal principal,
            @Valid @RequestBody ChatRequest request,
            HttpServletRequest httpRequest) {
        String rateKey = principal != null ? "user:" + principal.getId() : "ip:" + httpRequest.getRemoteAddr();
        enforceRateLimit(rateKey);
        ChatResponse response = chatbotService.chat(request, principal);
        return ResponseEntity.ok(ApiResponse.success(response));
    }

    private void enforceRateLimit(String key) {
        long now = System.currentTimeMillis();
        Deque<Long> timestamps = rateBuckets.computeIfAbsent(key, k -> new ArrayDeque<>());
        synchronized (timestamps) {
            while (!timestamps.isEmpty() && (now - timestamps.peekFirst()) > WINDOW_MS) {
                timestamps.pollFirst();
            }
            if (timestamps.size() >= MAX_REQUESTS_PER_MINUTE) {
                throw new BadRequestException("Too many AI requests. Please wait a minute before sending more messages.");
            }
            timestamps.addLast(now);
        }
    }

    @GetMapping("/status")
    public ResponseEntity<ApiResponse<Map<String, Object>>> getStatus(
            @AuthenticationPrincipal UserPrincipal principal) {
        String role = principal != null ? principal.getRole() : "GUEST";
        return ResponseEntity.ok(ApiResponse.success(Map.of(
                "configured", chatbotService.isConfigured(),
                "model", chatbotService.getModel(),
                "role", role
        )));
    }
}
