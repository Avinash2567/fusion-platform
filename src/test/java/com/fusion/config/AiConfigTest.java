package com.fusion.config;

import dev.langchain4j.model.chat.ChatModel;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;

import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest
class AiConfigTest {

    @Autowired
    private ChatModel chatModel;

    @Test
    void chatModelBeanExists() {
        assertThat(chatModel).isNotNull();
    }
}
