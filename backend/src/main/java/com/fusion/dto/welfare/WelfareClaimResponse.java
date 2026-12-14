package com.fusion.dto.welfare;

import com.fusion.entity.enums.WelfareClaimStatus;
import com.fusion.entity.enums.WelfareClaimType;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public class WelfareClaimResponse {

    private Long id;
    private Long workerId;
    private String workerName;
    private WelfareClaimType claimType;
    private BigDecimal amount;
    private String description;
    private WelfareClaimStatus status;
    private String adminNote;
    private LocalDateTime createdAt;
    private LocalDateTime resolvedAt;

    public WelfareClaimResponse() {
    }

    public WelfareClaimResponse(
            Long id,
            Long workerId,
            String workerName,
            WelfareClaimType claimType,
            BigDecimal amount,
            String description,
            WelfareClaimStatus status,
            String adminNote,
            LocalDateTime createdAt,
            LocalDateTime resolvedAt) {
        this.id = id;
        this.workerId = workerId;
        this.workerName = workerName;
        this.claimType = claimType;
        this.amount = amount;
        this.description = description;
        this.status = status;
        this.adminNote = adminNote;
        this.createdAt = createdAt;
        this.resolvedAt = resolvedAt;
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public Long getWorkerId() { return workerId; }
    public void setWorkerId(Long workerId) { this.workerId = workerId; }
    public String getWorkerName() { return workerName; }
    public void setWorkerName(String workerName) { this.workerName = workerName; }
    public WelfareClaimType getClaimType() { return claimType; }
    public void setClaimType(WelfareClaimType claimType) { this.claimType = claimType; }
    public BigDecimal getAmount() { return amount; }
    public void setAmount(BigDecimal amount) { this.amount = amount; }
    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }
    public WelfareClaimStatus getStatus() { return status; }
    public void setStatus(WelfareClaimStatus status) { this.status = status; }
    public String getAdminNote() { return adminNote; }
    public void setAdminNote(String adminNote) { this.adminNote = adminNote; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
    public LocalDateTime getResolvedAt() { return resolvedAt; }
    public void setResolvedAt(LocalDateTime resolvedAt) { this.resolvedAt = resolvedAt; }
}
