package com.fusion.dto.booking;

import com.fusion.entity.enums.BookingStatus;
import com.fusion.entity.enums.SkillCategory;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public class BookingResponse {

    private Long id;
    private Long customerId;
    private Long workerId;
    private SkillCategory serviceCategory;
    private String jobDescription;
    private BookingStatus status;
    private BigDecimal totalAmount;
    private LocalDateTime scheduledTime;
    private LocalDateTime createdAt;
    private LocalDateTime completedAt;

    public BookingResponse() {
    }

    public BookingResponse(
            Long id,
            Long customerId,
            Long workerId,
            SkillCategory serviceCategory,
            String jobDescription,
            BookingStatus status,
            BigDecimal totalAmount,
            LocalDateTime scheduledTime,
            LocalDateTime createdAt,
            LocalDateTime completedAt) {
        this.id = id;
        this.customerId = customerId;
        this.workerId = workerId;
        this.serviceCategory = serviceCategory;
        this.jobDescription = jobDescription;
        this.status = status;
        this.totalAmount = totalAmount;
        this.scheduledTime = scheduledTime;
        this.createdAt = createdAt;
        this.completedAt = completedAt;
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public Long getCustomerId() {
        return customerId;
    }

    public void setCustomerId(Long customerId) {
        this.customerId = customerId;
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

    public BookingStatus getStatus() {
        return status;
    }

    public void setStatus(BookingStatus status) {
        this.status = status;
    }

    public BigDecimal getTotalAmount() {
        return totalAmount;
    }

    public void setTotalAmount(BigDecimal totalAmount) {
        this.totalAmount = totalAmount;
    }

    public LocalDateTime getScheduledTime() {
        return scheduledTime;
    }

    public void setScheduledTime(LocalDateTime scheduledTime) {
        this.scheduledTime = scheduledTime;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(LocalDateTime createdAt) {
        this.createdAt = createdAt;
    }

    public LocalDateTime getCompletedAt() {
        return completedAt;
    }

    public void setCompletedAt(LocalDateTime completedAt) {
        this.completedAt = completedAt;
    }
}
