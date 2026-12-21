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
import java.util.Iterator;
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
        String rateKey = principal != null ? "user:" + principal.getId() : "ip:" + resolveClientIp(httpRequest);
        enforceRateLimit(rateKey);
        ChatResponse response = chatbotService.chat(request, principal);
        return ResponseEntity.ok(ApiResponse.success(response));
    }

    private String resolveClientIp(HttpServletRequest request) {
        String forwarded = request.getHeader("X-Forwarded-For");
        if (forwarded != null && !forwarded.isBlank()) {
            return forwarded.split(",")[0].trim();
        }
        String realIp = request.getHeader("X-Real-IP");
        if (realIp != null && !realIp.isBlank()) {
            return realIp.trim();
        }
        return request.getRemoteAddr();
    }

    private void enforceRateLimit(String key) {
        long now = System.currentTimeMillis();
        if (rateBuckets.size() > 1000) {
            Iterator<Map.Entry<String, Deque<Long>>> it = rateBuckets.entrySet().iterator();
            while (it.hasNext()) {
                Deque<Long> q = it.next().getValue();
                synchronized (q) {
                    Long last = q.peekLast();
                    if (last == null || (now - last) > WINDOW_MS) {
                        it.remove();
                    }
                }
            }
        }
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
