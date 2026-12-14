package com.fusion.dto.booking;

import java.time.LocalDateTime;

public class BookingMessageResponse {

    private Long id;
    private Long bookingId;
    private Long senderId;
    private String senderName;
    private String content;
    private LocalDateTime createdAt;

    public BookingMessageResponse() {
    }

    public BookingMessageResponse(
            Long id,
            Long bookingId,
            Long senderId,
            String senderName,
            String content,
            LocalDateTime createdAt) {
        this.id = id;
        this.bookingId = bookingId;
        this.senderId = senderId;
        this.senderName = senderName;
        this.content = content;
        this.createdAt = createdAt;
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public Long getBookingId() {
        return bookingId;
    }

    public void setBookingId(Long bookingId) {
        this.bookingId = bookingId;
    }

    public Long getSenderId() {
        return senderId;
    }

    public void setSenderId(Long senderId) {
        this.senderId = senderId;
    }

    public String getSenderName() {
        return senderName;
    }

    public void setSenderName(String senderName) {
        this.senderName = senderName;
    }

    public String getContent() {
        return content;
    }

    public void setContent(String content) {
        this.content = content;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(LocalDateTime createdAt) {
        this.createdAt = createdAt;
    }
}
