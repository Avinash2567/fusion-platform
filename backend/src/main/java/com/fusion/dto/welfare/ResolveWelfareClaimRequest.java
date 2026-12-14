package com.fusion.dto.welfare;

import com.fusion.entity.enums.WelfareClaimStatus;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public class ResolveWelfareClaimRequest {

    @NotNull(message = "Status is required")
    private WelfareClaimStatus status;

    @Size(max = 1000, message = "Admin note must be at most 1000 characters")
    private String adminNote;

    public ResolveWelfareClaimRequest() {
    }

    public WelfareClaimStatus getStatus() {
        return status;
    }

    public void setStatus(WelfareClaimStatus status) {
        this.status = status;
    }

    public String getAdminNote() {
        return adminNote;
    }

    public void setAdminNote(String adminNote) {
        this.adminNote = adminNote;
    }
}
