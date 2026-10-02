package com.fusion.dto.dispute;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public class ResolveDisputeRequest {
    @NotBlank(message = "Resolution is required")
    @Size(max = 1000)
    private String resolution;

    @Size(max = 1000)
    private String adminNotes;

    public ResolveDisputeRequest() {}

    public ResolveDisputeRequest(String resolution, String adminNotes) {
        this.resolution = resolution;
        this.adminNotes = adminNotes;
    }

    public String getResolution() { return resolution; }
    public void setResolution(String resolution) { this.resolution = resolution; }
    public String getAdminNotes() { return adminNotes; }
    public void setAdminNotes(String adminNotes) { this.adminNotes = adminNotes; }
}
