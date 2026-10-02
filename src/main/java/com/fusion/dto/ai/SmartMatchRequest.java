package com.fusion.dto.ai;

import jakarta.validation.constraints.NotBlank;

public class SmartMatchRequest {
    @NotBlank(message = "Service requirement is required")
    private String requirement;

    @NotBlank(message = "Location is required")
    private String location;

    private String context;

    public SmartMatchRequest() {}

    public SmartMatchRequest(String requirement, String location, String context) {
        this.requirement = requirement;
        this.location = location;
        this.context = context;
    }

    public String getRequirement() { return requirement; }
    public void setRequirement(String requirement) { this.requirement = requirement; }
    public String getLocation() { return location; }
    public void setLocation(String location) { this.location = location; }
    public String getContext() { return context; }
    public void setContext(String context) { this.context = context; }
}
