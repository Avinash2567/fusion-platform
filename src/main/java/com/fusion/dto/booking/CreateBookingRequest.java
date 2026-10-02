package com.fusion.dto.booking;

import com.fusion.entity.enums.SkillCategory;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Future;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public class CreateBookingRequest {

    @NotNull(message = "Worker id is required")
    private Long workerId;

    @NotNull(message = "Service category is required")
    private SkillCategory serviceCategory;

    @NotBlank(message = "Job description is required")
    @Size(max = 1000, message = "Job description must be at most 1000 characters")
    private String jobDescription;

    @NotNull(message = "Scheduled time is required")
    @Future(message = "Scheduled time must be in the future")
    private LocalDateTime scheduledTime;

    @NotNull(message = "Estimated hours is required")
    @DecimalMin(value = "0.5", message = "Estimated hours must be at least 0.5")
    private BigDecimal estimatedHours;

    public CreateBookingRequest() {
    }

    public Long getWorkerId() {
        return workerId;
    }

    public void setWorkerId(Long workerId) {
        this.workerId = workerId;
    }

    public SkillCategory getServiceCategory() {
        return serviceCategory;
    }

    public void setServiceCategory(SkillCategory serviceCategory) {
        this.serviceCategory = serviceCategory;
    }

    public String getJobDescription() {
        return jobDescription;
    }

    public void setJobDescription(String jobDescription) {
        this.jobDescription = jobDescription;
    }

    public LocalDateTime getScheduledTime() {
        return scheduledTime;
    }

    public void setScheduledTime(LocalDateTime scheduledTime) {
        this.scheduledTime = scheduledTime;
    }

    public BigDecimal getEstimatedHours() {
        return estimatedHours;
    }

    public void setEstimatedHours(BigDecimal estimatedHours) {
        this.estimatedHours = estimatedHours;
    }
}
