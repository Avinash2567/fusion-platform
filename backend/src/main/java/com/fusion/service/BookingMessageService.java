package com.fusion.service;

import com.fusion.dto.booking.BookingMessageResponse;
import com.fusion.dto.booking.CreateBookingMessageRequest;
import com.fusion.entity.Booking;
import com.fusion.entity.BookingMessage;
import com.fusion.entity.User;
import com.fusion.entity.enums.Role;
import com.fusion.repository.BookingMessageRepository;
import com.fusion.repository.BookingRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
public class BookingMessageService {

    private final BookingMessageRepository bookingMessageRepository;
    private final BookingRepository bookingRepository;
    private final CurrentUserService currentUserService;

    public BookingMessageService(
            BookingMessageRepository bookingMessageRepository,
            BookingRepository bookingRepository,
            CurrentUserService currentUserService) {
        this.bookingMessageRepository = bookingMessageRepository;
        this.bookingRepository = bookingRepository;
        this.currentUserService = currentUserService;
    }

    @Transactional(readOnly = true)
    public List<BookingMessageResponse> list(Long bookingId) {
        User currentUser = currentUserService.requireCurrentUser();
        Booking booking = findBooking(bookingId);
        assertParticipant(booking, currentUser);
        return bookingMessageRepository.findByBookingIdOrderByCreatedAtAsc(bookingId).stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional
    public BookingMessageResponse create(Long bookingId, CreateBookingMessageRequest request) {
        User currentUser = currentUserService.requireCurrentUser();
        Booking booking = findBooking(bookingId);
        assertParticipant(booking, currentUser);
        BookingMessage message = BookingMessage.builder()
                .booking(booking)
                .sender(currentUser)
                .content(request.getContent().trim())
                .build();
        return toResponse(bookingMessageRepository.save(message));
    }

    private Booking findBooking(Long bookingId) {
        return bookingRepository.findById(bookingId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Booking not found"));
    }

    private void assertParticipant(Booking booking, User currentUser) {
        boolean isCustomer = booking.getCustomer().getId().equals(currentUser.getId());
        boolean isWorker = booking.getWorker().getUser().getId().equals(currentUser.getId());
        boolean isAdmin = currentUser.getRole() == Role.COOP_ADMIN;
        if (!isCustomer && !isWorker && !isAdmin) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Not allowed to access messages for this booking");
        }
    }

    private BookingMessageResponse toResponse(BookingMessage message) {
        return new BookingMessageResponse(
                message.getId(),
                message.getBooking().getId(),
                message.getSender().getId(),
                message.getSender().getFullName(),
                message.getContent(),
                message.getCreatedAt());
    }
}
