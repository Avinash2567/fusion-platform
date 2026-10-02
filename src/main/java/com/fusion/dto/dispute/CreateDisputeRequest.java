package com.fusion.dto.dispute;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public class CreateDisputeRequest {
    @NotNull(message = "Booking ID is required")
    private Long bookingId;

    @NotBlank(message = "Reason is required")
    @Size(max = 255)
    private String reason;

    @NotBlank(message = "Description is required")
    @Size(max = 1000)
    private String description;

    public CreateDisputeRequest() {}

    public CreateDisputeRequest(Long bookingId, String reason, String description) {
        this.bookingId = bookingId;
        this.reason = reason;
        this.description = description;
    }

    public Long getBookingId() { return bookingId; }
    public void setBookingId(Long bookingId) { this.bookingId = bookingId; }
    public String getReason() { return reason; }
    public void setReason(String reason) { this.reason = reason; }
    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }
}
