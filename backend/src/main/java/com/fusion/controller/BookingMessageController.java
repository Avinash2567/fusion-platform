package com.fusion.controller;

import com.fusion.dto.booking.BookingMessageResponse;
import com.fusion.dto.booking.CreateBookingMessageRequest;
import com.fusion.service.BookingMessageService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/v1/bookings/{bookingId}/messages")
public class BookingMessageController {

    private final BookingMessageService bookingMessageService;

    public BookingMessageController(BookingMessageService bookingMessageService) {
        this.bookingMessageService = bookingMessageService;
    }

    @GetMapping
    public ResponseEntity<List<BookingMessageResponse>> list(@PathVariable Long bookingId) {
        return ResponseEntity.ok(bookingMessageService.list(bookingId));
    }

    @PostMapping
    public ResponseEntity<BookingMessageResponse> create(
            @PathVariable Long bookingId,
            @Valid @RequestBody CreateBookingMessageRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(bookingMessageService.create(bookingId, request));
    }
}
