package com.fusion.dto.escrow;

import com.fusion.entity.enums.EscrowStatus;
import java.math.BigDecimal;
import java.time.LocalDateTime;

public class EscrowResponse {
    private Long id;
    private Long bookingId;
    private BigDecimal amount;
    private EscrowStatus status;
    private LocalDateTime transactionTimestamp;
    private LocalDateTime releasedAt;

    public EscrowResponse() {}

    public EscrowResponse(Long id, Long bookingId, BigDecimal amount, EscrowStatus status, LocalDateTime transactionTimestamp, LocalDateTime releasedAt) {
        this.id = id;
        this.bookingId = bookingId;
        this.amount = amount;
        this.status = status;
        this.transactionTimestamp = transactionTimestamp;
        this.releasedAt = releasedAt;
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public Long getBookingId() { return bookingId; }
    public void setBookingId(Long bookingId) { this.bookingId = bookingId; }
    public BigDecimal getAmount() { return amount; }
    public void setAmount(BigDecimal amount) { this.amount = amount; }
    public EscrowStatus getStatus() { return status; }
    public void setStatus(EscrowStatus status) { this.status = status; }
    public LocalDateTime getTransactionTimestamp() { return transactionTimestamp; }
    public void setTransactionTimestamp(LocalDateTime transactionTimestamp) { this.transactionTimestamp = transactionTimestamp; }
    public LocalDateTime getReleasedAt() { return releasedAt; }
    public void setReleasedAt(LocalDateTime releasedAt) { this.releasedAt = releasedAt; }
}
