
package NestVantage.API.controller;

import NestVantage.API.entity.Conversation;
import NestVantage.API.service.ConversationPersistenceService;
import NestVantage.API.service.ai.DashboardAIContextService;
import NestVantage.API.service.ai.GeminiService;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.access.AccessDeniedException;

import java.util.Map;

@RestController
@RequestMapping("/api/ai")
@CrossOrigin(origins = "http://localhost:5173")
@PreAuthorize("hasAnyRole('ADMIN', 'SALES_HEAD', 'SALES_EXECUTIVE')")
public class AIChatController {

    private final GeminiService geminiService;
    private final ConversationPersistenceService persistenceService;
    private final DashboardAIContextService dashboardAIContextService;

    public AIChatController(
            GeminiService geminiService,
            ConversationPersistenceService persistenceService,
            DashboardAIContextService dashboardAIContextService) {

        this.geminiService = geminiService;
        this.persistenceService = persistenceService;
        this.dashboardAIContextService = dashboardAIContextService;
    }

    // --------------------------------------------------
    // BUYER CHAT
    // Existing endpoint and persistence are preserved.
    // --------------------------------------------------

    @PostMapping("/chat")
    public ResponseEntity<?> chat(
            @RequestBody Map<String, Object> request) {

        String message = (String) request.get("message");

        if (message == null || message.isBlank()) {
            return ResponseEntity.badRequest()
                    .body(Map.of("error", "Message cannot be empty."));
        }

        try {
            Long conversationId = null;

            Object idValue = request.get("conversationId");

            if (idValue instanceof Number) {
                conversationId = ((Number) idValue).longValue();
            }

            String buyerName = (String) request.get("buyerName");
            String budget = (String) request.get("budget");
            String requirements = (String) request.get("requirements");
            String language = (String) request.get("language");

            Conversation conversation =
                    persistenceService.getOrCreateConversation(
                            conversationId,
                            buyerName,
                            budget,
                            requirements,
                            language
                    );

            persistenceService.saveMessage(
                    conversation, "BUYER", message
            );

            String chatHistory = (String) request.get("context");

            String aiInput = (chatHistory == null || chatHistory.isBlank())
                    ? message
                    : chatHistory + "\nUser: " + message;

            // Use the original Buyer Chat AI prompt and fact sheets.
            String reply = geminiService.generateReply(aiInput);

            persistenceService.saveMessage(
                    conversation, "AI", reply
            );

            return ResponseEntity.ok(
                    Map.of(
                            "conversationId", conversation.getId(),
                            "reply", reply
                    )
            );

        } catch (AccessDeniedException exception) {

            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of("error", exception.getMessage()));

        } catch (IllegalArgumentException exception) {

            return ResponseEntity.badRequest()
                    .body(Map.of("error", exception.getMessage()));

        } catch (Exception exception) {

            exception.printStackTrace();

            return ResponseEntity.status(HttpStatus.BAD_GATEWAY)
                    .body(Map.of(
                            "error",
                            "AI service is temporarily unavailable. Please try again."
                    ));
        }
    }

    // --------------------------------------------------
    // DASHBOARD AI
    // Read-only business assistant.
    // Does not write to buyer conversations or business records.
    // --------------------------------------------------

    @PostMapping("/dashboard-chat")
    public ResponseEntity<?> dashboardChat(
            @RequestBody Map<String, Object> request) {

        String message = (String) request.get("message");

        if (message == null || message.isBlank()) {
            return ResponseEntity.badRequest()
                    .body(Map.of("error", "Message cannot be empty."));
        }

        try {
            // Build trusted business context from the authenticated user's role.
            String businessContext =
                    dashboardAIContextService.buildContextForCurrentUser();

            // Frontend context is only recent conversation history.
            // It is never used as a source of business facts.
            String chatHistory = (String) request.get("context");

            String aiInput = (chatHistory == null || chatHistory.isBlank())
                    ? message
                    : chatHistory + "\nUser: " + message;

            String reply = geminiService.generateDashboardReply(
                    businessContext,
                    aiInput
            );

            return ResponseEntity.ok(
                    Map.of("reply", reply)
            );

        } catch (AccessDeniedException exception) {

            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body(Map.of("error", exception.getMessage()));

        } catch (IllegalArgumentException exception) {

            return ResponseEntity.badRequest()
                    .body(Map.of("error", exception.getMessage()));

        } catch (Exception exception) {

            exception.printStackTrace();

            return ResponseEntity.status(HttpStatus.BAD_GATEWAY)
                    .body(Map.of(
                            "error",
                            "Dashboard AI is temporarily unavailable. Please try again."
                    ));
                }
    }
}
