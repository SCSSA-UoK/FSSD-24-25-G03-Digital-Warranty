package com.warrantrack.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.warrantrack.dto.chat.ChatMessageDto;
import com.warrantrack.dto.chat.ChatRequest;
import com.warrantrack.dto.chat.ChatResponse;
import com.warrantrack.dto.chat.UiActionDto;
import com.warrantrack.exception.BadRequestException;
import com.warrantrack.security.UserPrincipal;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;

/**
 * Agentic AI Chatbot powered by Groq's OpenAI-compatible Chat Completions API
 * with native tool/function calling to automate WarranTrack workflows.
 */
@Service
public class ChatbotService {

    private static final Logger log = LoggerFactory.getLogger(ChatbotService.class);
    private static final int MAX_TOOL_ROUNDS = 6;

    @Value("${app.groq.api-key:}")
    private String apiKey;

    @Value("${app.groq.model:llama-3.3-70b-versatile}")
    private String model;

    @Value("${app.groq.base-url:https://api.groq.com/openai/v1}")
    private String baseUrl;

    private final ChatToolExecutor toolExecutor;
    private final ObjectMapper objectMapper;
    private final HttpClient httpClient;
    private volatile String activeModelOverride;

    private static final List<String> PREFERRED_MODELS = List.of(
            "llama-3.3-70b-versatile",
            "openai/gpt-oss-120b",
            "openai/gpt-oss-20b",
            "llama-3.1-8b-instant",
            "qwen/qwen3.8-27b"
    );

    public ChatbotService(ChatToolExecutor toolExecutor, ObjectMapper objectMapper) {
        this.toolExecutor = toolExecutor;
        this.objectMapper = objectMapper;
        this.httpClient = HttpClient.newBuilder()
                .connectTimeout(Duration.ofSeconds(15))
                .build();
    }

    public boolean isConfigured() {
        return apiKey != null && !apiKey.isBlank();
    }

    public String getModel() {
        return activeModelOverride != null ? activeModelOverride : model;
    }

    public ChatResponse chat(ChatRequest request, UserPrincipal principal) {
        if (!isConfigured()) {
            log.warn("Chatbot requested but Groq API key is not configured.");
            throw new BadRequestException("AI Assistant is currently unavailable. Please contact support.");
        }

        String role = principal != null ? principal.getRole() : "GUEST";
        List<Map<String, Object>> tools = toolExecutor.getToolsForRole(role);
        List<Map<String, Object>> messages = new ArrayList<>();

        messages.add(Map.of(
                "role", "system",
                "content", buildSystemPrompt(principal, role)
        ));

        // Keep last 16 messages to stay concise and well within context limits
        List<ChatMessageDto> history = request.getMessages();
        int startIdx = Math.max(0, history.size() - 16);
        for (int i = startIdx; i < history.size(); i++) {
            ChatMessageDto msg = history.get(i);
            String msgRole = "assistant".equalsIgnoreCase(msg.getRole()) ? "assistant" : "user";
            messages.add(Map.of("role", msgRole, "content", msg.getContent()));
        }

        List<String> actionsExecuted = new ArrayList<>();
        List<UiActionDto> uiActions = new ArrayList<>();

        for (int round = 0; round < MAX_TOOL_ROUNDS; round++) {
            JsonNode responseJson = callGroq(messages, tools);
            JsonNode choice = responseJson.path("choices").path(0);
            JsonNode assistantMessage = choice.path("message");
            JsonNode toolCalls = assistantMessage.path("tool_calls");

            if (toolCalls.isArray() && !toolCalls.isEmpty()) {
                // Record the assistant's tool_calls message in the conversation
                Map<String, Object> assistantMsgMap = new LinkedHashMap<>();
                assistantMsgMap.put("role", "assistant");
                assistantMsgMap.put("content", assistantMessage.hasNonNull("content") ? assistantMessage.get("content").asText() : "");
                assistantMsgMap.put("tool_calls", objectMapper.convertValue(toolCalls, List.class));
                messages.add(assistantMsgMap);

                for (JsonNode toolCall : toolCalls) {
                    String callId = toolCall.path("id").asText();
                    String fnName = toolCall.path("function").path("name").asText();
                    String argsRaw = toolCall.path("function").path("arguments").asText("{}");

                    JsonNode argsNode;
                    try {
                        argsNode = objectMapper.readTree(argsRaw.isBlank() ? "{}" : argsRaw);
                    } catch (Exception e) {
                        argsNode = objectMapper.createObjectNode();
                    }

                    log.debug("Executing chatbot tool '{}' for role '{}' with args: {}", fnName, role, argsRaw);
                    ChatToolExecutor.ToolExecutionResult execResult = toolExecutor.executeTool(fnName, argsNode, principal);
                    if (execResult.actionLabel() != null) {
                        actionsExecuted.add(execResult.actionLabel());
                    }
                    if (execResult.uiAction() != null) {
                        uiActions.add(execResult.uiAction());
                    }

                    Map<String, Object> toolResultMsg = new LinkedHashMap<>();
                    toolResultMsg.put("role", "tool");
                    toolResultMsg.put("tool_call_id", callId);
                    toolResultMsg.put("content", execResult.jsonResult());
                    messages.add(toolResultMsg);
                }
                continue;
            }

            String replyText = assistantMessage.path("content").asText("");
            if (replyText.isBlank()) {
                replyText = "I completed the requested action, but didn't receive a text summary. Please check your dashboard for details.";
            }
            return new ChatResponse(replyText, actionsExecuted, uiActions, getModel());
        }

        return new ChatResponse(
                "I performed several steps, but the request reached the maximum tool-execution depth. Please check your dashboard or ask a follow-up question.",
                actionsExecuted,
                uiActions,
                getModel()
        );
    }

    private JsonNode callGroq(List<Map<String, Object>> messages, List<Map<String, Object>> tools) {
        String currentModel = getModel();
        Set<String> triedModels = new HashSet<>();
        triedModels.add(currentModel);

        try {
            HttpResponse<String> response = sendChatRequest(currentModel, messages, tools);

            for (int attempt = 0; attempt < 3; attempt++) {
                boolean isModelNotFound = response.statusCode() == 404 && response.body().contains("model_not_found");
                boolean isRateLimited = response.statusCode() == 429;
                if (!isModelNotFound && !isRateLimited) {
                    break;
                }

                log.warn("Groq model '{}' returned {} ({}). Discovering fallback model...",
                        currentModel, response.statusCode(), isRateLimited ? "rate_limited" : "model_not_found");
                String fallback = discoverAvailableModel(triedModels);
                if (fallback == null) {
                    break;
                }

                triedModels.add(fallback);
                if (isModelNotFound) {
                    activeModelOverride = fallback;
                }
                currentModel = fallback;
                log.info("Retrying Groq request with fallback model '{}'", fallback);
                response = sendChatRequest(fallback, messages, tools);
            }

            if (response.statusCode() == 401) {
                throw new BadRequestException("Invalid Groq API key. Please check GROQ_API_KEY in backend/.env.");
            }
            if (response.statusCode() == 429) {
                throw new BadRequestException("Groq rate limit reached across available models. Please wait a moment and try again.");
            }
            if (response.statusCode() < 200 || response.statusCode() >= 300) {
                log.error("Groq API error ({}): {}", response.statusCode(), response.body());
                throw new BadRequestException("AI service error (" + response.statusCode() + "). Please try again.");
            }

            return objectMapper.readTree(response.body());
        } catch (BadRequestException e) {
            throw e;
        } catch (Exception e) {
            log.error("Failed to communicate with Groq API", e);
            throw new BadRequestException("Failed to reach Groq AI service: " + e.getMessage());
        }
    }

    private HttpResponse<String> sendChatRequest(String targetModel, List<Map<String, Object>> messages, List<Map<String, Object>> tools) throws Exception {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("model", targetModel);
        body.put("messages", messages);
        body.put("temperature", 0.2);
        body.put("max_tokens", 1024);
        if (!tools.isEmpty()) {
            body.put("tools", tools);
            body.put("tool_choice", "auto");
        }

        String payload = objectMapper.writeValueAsString(body);
        String endpoint = baseUrl.endsWith("/") ? baseUrl + "chat/completions" : baseUrl + "/chat/completions";

        HttpRequest httpRequest = HttpRequest.newBuilder()
                .uri(URI.create(endpoint))
                .header("Authorization", "Bearer " + apiKey.trim())
                .header("Content-Type", "application/json")
                .timeout(Duration.ofSeconds(30))
                .POST(HttpRequest.BodyPublishers.ofString(payload))
                .build();

        return httpClient.send(httpRequest, HttpResponse.BodyHandlers.ofString());
    }

    private String discoverAvailableModel(Set<String> excludedModels) {
        try {
            String endpoint = baseUrl.endsWith("/") ? baseUrl + "models" : baseUrl + "/models";
            HttpRequest req = HttpRequest.newBuilder()
                    .uri(URI.create(endpoint))
                    .header("Authorization", "Bearer " + apiKey.trim())
                    .timeout(Duration.ofSeconds(15))
                    .GET()
                    .build();

            HttpResponse<String> resp = httpClient.send(req, HttpResponse.BodyHandlers.ofString());
            if (resp.statusCode() < 200 || resp.statusCode() >= 300) {
                log.warn("Failed to list Groq models ({}): {}", resp.statusCode(), resp.body());
                return null;
            }

            JsonNode data = objectMapper.readTree(resp.body()).path("data");
            List<String> availableIds = new ArrayList<>();
            for (JsonNode item : data) {
                String id = item.path("id").asText("");
                if (!id.isBlank() && !excludedModels.contains(id) && isChatCapableModel(id)) {
                    availableIds.add(id);
                }
            }

            for (String preferred : PREFERRED_MODELS) {
                if (availableIds.contains(preferred)) {
                    return preferred;
                }
            }
            return availableIds.isEmpty() ? null : availableIds.get(0);
        } catch (Exception e) {
            log.warn("Error discovering Groq models: {}", e.getMessage());
            return null;
        }
    }

    private boolean isChatCapableModel(String id) {
        String lower = id.toLowerCase();
        return !lower.contains("whisper")
                && !lower.contains("guard")
                && !lower.contains("orpheus")
                && !lower.contains("tts")
                && !lower.contains("safeguard");
    }

    private String buildSystemPrompt(UserPrincipal principal, String role) {
        String userLine = principal != null
                ? "Current user: " + principal.getEmail() + " (Role: " + role + "). All actions and data lookups are strictly scoped to this user's account."
                : "Current user: Unauthenticated guest visitor (Role: GUEST).";

        return """
                You are **WarranTrack AI**, the dedicated assistant and automation agent for **WarranTrack** (Smart Digital Warranty & After-Sales Service Platform).
                Today's date: %s.
                %s

                1. STRICT DOMAIN SCOPE (WARRANTRACK ONLY):
                - You ONLY answer questions and perform tasks related to WarranTrack: digital warranties, warranty QR verification, purchases, product catalog/inventory, POS billing, warranty claims, after-sales service, notifications, retailer onboarding, and platform administration.
                - If the user asks anything unrelated to WarranTrack (e.g. general knowledge, coding, weather, jokes, math, recipes, other apps), politely decline in one short sentence and remind them what you can help with on WarranTrack.

                2. USER-SPECIFIC & ROLE-SPECIFIC AUTOMATION:
                - You only have access to tools permitted for the current user's role (%s) and scoped strictly to their own account.
                - If a guest asks to view warranties, claims, or perform account actions, politely ask them to log in first (and offer to verify a public QR token if they have one).
                - If a user asks for an action outside their role, politely explain that it is only available to that specific role.
                - Claim FSM lifecycle: SUBMITTED -> UNDER_REVIEW (or CANCELLED); UNDER_REVIEW -> APPROVED / REJECTED / ADDITIONAL_INFO_REQUIRED / CANCELLED; APPROVED -> IN_PROGRESS / COMPLETED; IN_PROGRESS -> COMPLETED.

                3. USER-FRIENDLY RESPONSE STYLE:
                - Write in a warm, clear, conversational, and concise tone.
                - NEVER dump raw JSON or expose internal database/MongoDB IDs unless the user specifically asks for an ID. Refer to items by human-readable names (e.g. product name, brand, model, invoice number, expiry date, claim status).
                - Do NOT use wide Markdown tables (they break in a narrow chat window). Instead, use short bullet points with **bold** labels (e.g. `- **Product:** Sony WH-1000XM5 — Active (expires 2027-05-12)`).
                - NEVER fabricate data, dates, or statuses. Always call the appropriate read tool first.
                - When automating a write action (submitting a claim, approving/rejecting, creating a product), if any required detail is missing, ask a brief, friendly question; if everything is clear, execute the tool and confirm the outcome in plain English.
                """.formatted(LocalDate.now(), userLine, role);
    }
}
