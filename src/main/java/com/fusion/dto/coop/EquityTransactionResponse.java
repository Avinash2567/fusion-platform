package com.fusion.dto.coop;

import com.fusion.entity.enums.EquityTransactionType;
import java.math.BigDecimal;
import java.time.LocalDateTime;

public class EquityTransactionResponse {
    private Long id;
    private Long workerId;
    private Long bookingId;
    private BigDecimal points;
    private EquityTransactionType transactionType;
    private String description;
    private LocalDateTime createdAt;

    public EquityTransactionResponse() {}

    public EquityTransactionResponse(Long id, Long workerId, Long bookingId, BigDecimal points,
                                     EquityTransactionType transactionType, String description, LocalDateTime createdAt) {
        this.id = id;
        this.workerId = workerId;
        this.bookingId = bookingId;
        this.points = points;
        this.transactionType = transactionType;
        this.description = description;
        this.createdAt = createdAt;
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public Long getWorkerId() { return workerId; }
    public void setWorkerId(Long workerId) { this.workerId = workerId; }
    public Long getBookingId() { return bookingId; }
    public void setBookingId(Long bookingId) { this.bookingId = bookingId; }
    public BigDecimal getPoints() { return points; }
    public void setPoints(BigDecimal points) { this.points = points; }
    public EquityTransactionType getTransactionType() { return transactionType; }
    public void setTransactionType(EquityTransactionType transactionType) { this.transactionType = transactionType; }
    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
}
