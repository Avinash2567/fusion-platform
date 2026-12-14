package com.fusion.dto.ai;

public class AiChatResponse {

    private String reply;
    private boolean fallback;

    public AiChatResponse() {
    }

    public AiChatResponse(String reply, boolean fallback) {
        this.reply = reply;
        this.fallback = fallback;
    }

    public String getReply() {
        return reply;
    }

    public void setReply(String reply) {
        this.reply = reply;
    }

    public boolean isFallback() {
        return fallback;
    }

    public void setFallback(boolean fallback) {
        this.fallback = fallback;
    }
}