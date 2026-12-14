package com.fusion.service;

import com.fusion.dto.escrow.CreateEscrowRequest;
import com.fusion.dto.escrow.EscrowResponse;
import com.fusion.entity.Booking;
import com.fusion.entity.EscrowPayment;
import com.fusion.entity.User;
import com.fusion.entity.enums.EscrowStatus;
import com.fusion.repository.BookingRepository;
import com.fusion.repository.EscrowPaymentRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.List;

@Service
public class EscrowService {

    private final EscrowPaymentRepository escrowPaymentRepository;
    private final BookingRepository bookingRepository;
    private final CurrentUserService currentUserService;

    public EscrowService(
            EscrowPaymentRepository escrowPaymentRepository,
            BookingRepository bookingRepository,
            CurrentUserService currentUserService) {
        this.escrowPaymentRepository = escrowPaymentRepository;
        this.bookingRepository = bookingRepository;
        this.currentUserService = currentUserService;
    }

    @Transactional
    public EscrowResponse createEscrow(CreateEscrowRequest request) {
        User currentUser = currentUserService.requireCurrentUser();

        Booking booking = bookingRepository.findById(request.getBookingId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Booking not found"));

        if (!booking.getCustomer().getId().equals(currentUser.getId())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only the customer can create an escrow for this booking");
        }

        if (escrowPaymentRepository.findByBookingId(booking.getId()).isPresent()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Escrow already exists for this booking");
        }

        EscrowPayment escrow = EscrowPayment.builder()
                .booking(booking)
                .amount(request.getAmount())
                .status(EscrowStatus.HELD)
                .build();

        return toResponse(escrowPaymentRepository.save(escrow));
    }

    @Transactional(readOnly = true)
    public List<EscrowResponse> listPayments() {
        User currentUser = currentUserService.requireCurrentUser();
        List<EscrowPayment> payments = switch (currentUser.getRole()) {
            case COOP_ADMIN -> escrowPaymentRepository.findAll();
            case CUSTOMER -> escrowPaymentRepository.findByBooking_Customer_Id(currentUser.getId());
            case WORKER -> escrowPaymentRepository.findByBooking_Worker_User_Id(currentUser.getId());
        };
        return payments.stream().map(this::toResponse).toList();
    }

    @Transactional
    public EscrowResponse releaseEscrow(Long bookingId) {
        EscrowPayment escrow = escrowPaymentRepository.findByBookingId(bookingId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Escrow not found"));

        if (escrow.getStatus() != EscrowStatus.HELD) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Escrow is already finalized");
        }

        User currentUser = currentUserService.requireCurrentUser();
        if (!escrow.getBooking().getCustomer().getId().equals(currentUser.getId())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Not authorized to release this escrow");
        }

        escrow.setStatus(EscrowStatus.RELEASED_TO_WORKER);
        escrow.setReleasedAt(LocalDateTime.now());
        return toResponse(escrowPaymentRepository.save(escrow));
    }

    @Transactional
    public EscrowResponse refundEscrow(Long bookingId) {
        EscrowPayment escrow = escrowPaymentRepository.findByBookingId(bookingId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Escrow not found"));

        if (escrow.getStatus() != EscrowStatus.HELD) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Escrow is already finalized");
        }

        User currentUser = currentUserService.requireCurrentUser();
        if (!escrow.getBooking().getCustomer().getId().equals(currentUser.getId())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Not authorized to refund this escrow");
        }

        escrow.setStatus(EscrowStatus.REFUNDED);
        escrow.setReleasedAt(LocalDateTime.now());
        return toResponse(escrowPaymentRepository.save(escrow));
    }

    private EscrowResponse toResponse(EscrowPayment escrow) {
        return new EscrowResponse(
                escrow.getId(),
                escrow.getBooking().getId(),
                escrow.getAmount(),
                escrow.getStatus(),
                escrow.getTransactionTimestamp(),
                escrow.getReleasedAt()
        );
    }
}
