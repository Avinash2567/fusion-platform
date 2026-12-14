package com.fusion.controller;

import com.fusion.dto.ai.AiChatRequest;
import com.fusion.dto.ai.AiChatResponse;
import com.fusion.dto.ai.DisputeSummaryResponse;
import com.fusion.dto.ai.FairPriceRequest;
import com.fusion.dto.ai.FairPriceResponse;
import com.fusion.dto.ai.SmartMatchRequest;
import com.fusion.dto.ai.SmartMatchResponse;
import com.fusion.service.AiService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/ai")
public class AiController {

    private final AiService aiService;

    public AiController(AiService aiService) {
        this.aiService = aiService;
    }

    @PostMapping("/smart-match")
    public ResponseEntity<SmartMatchResponse> smartMatch(@Valid @RequestBody SmartMatchRequest request) {
        return ResponseEntity.ok(aiService.getSmartMatch(request));
    }

    @PostMapping("/fair-price")
    public ResponseEntity<FairPriceResponse> fairPrice(@Valid @RequestBody FairPriceRequest request) {
        return ResponseEntity.ok(aiService.getFairPrice(request));
    }

    @PostMapping("/chat")
    public ResponseEntity<AiChatResponse> chat(@Valid @RequestBody AiChatRequest request) {
        return ResponseEntity.ok(aiService.chat(request));
    }

    @GetMapping("/dispute-summary/{bookingId}")
    public ResponseEntity<DisputeSummaryResponse> getDisputeSummary(@PathVariable Long bookingId) {
        return ResponseEntity.ok(aiService.getDisputeSummary(bookingId));
    }
}
