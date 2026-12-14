package com.fusion.config;

import dev.langchain4j.model.chat.ChatModel;
import dev.langchain4j.model.chat.request.ChatRequest;
import dev.langchain4j.model.chat.response.ChatResponse;
import dev.langchain4j.model.googleai.GoogleAiGeminiChatModel;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.time.Duration;

@Configuration
public class AiConfig {

    @Value("${fusion.ai.gemini.api-key:}")
    private String apiKey;

    @Value("${fusion.ai.gemini.model-name:gemini-3.5-flash-lite}")
    private String modelName;

    @Bean
    public ChatModel geminiChatModel() {
        if (apiKey == null || apiKey.isBlank()) {
            return new ChatModel() {
                @Override
                public ChatResponse doChat(ChatRequest chatRequest) {
                    throw new IllegalStateException("GEMINI_API_KEY is missing");
                }
            };
        }
        return GoogleAiGeminiChatModel.builder()
                .apiKey(apiKey)
                .modelName(modelName)
                .timeout(Duration.ofSeconds(20))
                .build();
    }
}
