package com.fusion.dto.ai;

import java.util.List;

public class SmartMatchResponse {
    private List<MatchedWorker> matches;
    private String aiReasoning;

    public SmartMatchResponse() {}
    public SmartMatchResponse(List<MatchedWorker> matches, String aiReasoning) {
        this.matches = matches;
        this.aiReasoning = aiReasoning;
    }

    public List<MatchedWorker> getMatches() { return matches; }
    public void setMatches(List<MatchedWorker> matches) { this.matches = matches; }
    public String getAiReasoning() { return aiReasoning; }
    public void setAiReasoning(String aiReasoning) { this.aiReasoning = aiReasoning; }

    public static class MatchedWorker {
        private Long workerId;
        private String name;
        private String skillCategory;
        private Double rating;
        private String reason;

        public MatchedWorker() {}
        public MatchedWorker(Long workerId, String name, String skillCategory, Double rating, String reason) {
            this.workerId = workerId;
            this.name = name;
            this.skillCategory = skillCategory;
            this.rating = rating;
            this.reason = reason;
        }

        public Long getWorkerId() { return workerId; }
        public void setWorkerId(Long workerId) { this.workerId = workerId; }
        public String getName() { return name; }
        public void setName(String name) { this.name = name; }
        public String getSkillCategory() { return skillCategory; }
        public void setSkillCategory(String skillCategory) { this.skillCategory = skillCategory; }
        public Double getRating() { return rating; }
        public void setRating(Double rating) { this.rating = rating; }
        public String getReason() { return reason; }
        public void setReason(String reason) { this.reason = reason; }
    }
}
