package com.fusion.service;

import com.fusion.dto.dispute.CreateDisputeRequest;
import com.fusion.dto.dispute.DisputeResponse;
import com.fusion.dto.dispute.ResolveDisputeRequest;
import com.fusion.entity.Booking;
import com.fusion.entity.Dispute;
import com.fusion.entity.User;
import com.fusion.entity.enums.DisputeStatus;
import com.fusion.entity.enums.Role;
import com.fusion.repository.BookingRepository;
import com.fusion.repository.DisputeRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.List;

@Service
public class DisputeService {

    private final DisputeRepository disputeRepository;
    private final BookingRepository bookingRepository;
    private final CurrentUserService currentUserService;

    public DisputeService(
            DisputeRepository disputeRepository,
            BookingRepository bookingRepository,
            CurrentUserService currentUserService) {
        this.disputeRepository = disputeRepository;
        this.bookingRepository = bookingRepository;
        this.currentUserService = currentUserService;
    }

    @Transactional
    public DisputeResponse createDispute(CreateDisputeRequest request) {
        User currentUser = currentUserService.requireCurrentUser();

        Booking booking = bookingRepository.findById(request.getBookingId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Booking not found"));

        boolean isCustomer = booking.getCustomer().getId().equals(currentUser.getId());
        boolean isWorker = booking.getWorker().getUser().getId().equals(currentUser.getId());

        if (!isCustomer && !isWorker) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only involved customer or worker can raise a dispute");
        }

        List<Dispute> existingDisputes = disputeRepository.findByBookingId(booking.getId());
        boolean hasActiveDispute = existingDisputes.stream()
                .anyMatch(d -> d.getStatus() == DisputeStatus.OPEN);

        if (hasActiveDispute) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "An active dispute already exists for this booking");
        }

        Dispute dispute = Dispute.builder()
                .booking(booking)
                .raisedBy(currentUser)
                .reason(request.getReason())
                .description(request.getDescription())
                .status(DisputeStatus.OPEN)
                .build();

        return toResponse(disputeRepository.save(dispute));
    }

    @Transactional(readOnly = true)
    public DisputeResponse getDispute(Long id) {
        Dispute dispute = disputeRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Dispute not found"));

        User currentUser = currentUserService.requireCurrentUser();
        boolean isCustomer = dispute.getBooking().getCustomer().getId().equals(currentUser.getId());
        boolean isWorker = dispute.getBooking().getWorker().getUser().getId().equals(currentUser.getId());
        boolean isAdmin = currentUser.getRole() == Role.COOP_ADMIN;

        if (!isCustomer && !isWorker && !isAdmin) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Not authorized to view this dispute");
        }

        return toResponse(dispute);
    }

    @Transactional(readOnly = true)
    public List<DisputeResponse> listDisputes() {
        User currentUser = currentUserService.requireCurrentUser();
        List<Dispute> disputes = switch (currentUser.getRole()) {
            case COOP_ADMIN -> disputeRepository.findAll();
            case CUSTOMER -> disputeRepository.findByBooking_Customer_Id(currentUser.getId());
            case WORKER -> disputeRepository.findByBooking_Worker_User_Id(currentUser.getId());
        };
        return disputes.stream().map(this::toResponse).toList();
    }

    @Transactional
    public DisputeResponse resolveDispute(Long id, ResolveDisputeRequest request) {
        Dispute dispute = disputeRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Dispute not found"));

        User currentUser = currentUserService.requireCurrentUser();
        if (currentUser.getRole() != Role.COOP_ADMIN) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only admins can resolve disputes");
        }

        if (dispute.getStatus() != DisputeStatus.OPEN) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Dispute is already resolved");
        }

        dispute.setStatus(DisputeStatus.RESOLVED);
        dispute.setResolution(request.getResolution());
        dispute.setAdminNotes(request.getAdminNotes());
        dispute.setResolvedAt(LocalDateTime.now());

        return toResponse(disputeRepository.save(dispute));
    }

    private DisputeResponse toResponse(Dispute dispute) {
        return new DisputeResponse(
                dispute.getId(),
                dispute.getBooking().getId(),
                dispute.getRaisedBy().getId(),
                dispute.getReason(),
                dispute.getDescription(),
                dispute.getStatus(),
                dispute.getAdminNotes(),
                dispute.getResolution(),
                dispute.getCreatedAt(),
                dispute.getResolvedAt()
        );
    }
}
