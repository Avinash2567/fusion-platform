package com.fusion.service;

import com.fusion.dto.booking.BookingResponse;
import com.fusion.dto.booking.CreateBookingRequest;
import com.fusion.dto.booking.UpdateBookingStatusRequest;
import com.fusion.entity.Booking;
import com.fusion.entity.User;
import com.fusion.entity.WorkerProfile;
import com.fusion.entity.enums.BookingStatus;
import com.fusion.entity.enums.Role;
import com.fusion.entity.enums.WorkerAvailabilityStatus;
import com.fusion.repository.BookingRepository;
import com.fusion.repository.WorkerProfileRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.util.EnumMap;
import java.util.EnumSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

@Service
public class BookingService {

    private static final Map<BookingStatus, Set<BookingStatus>> ALLOWED_TRANSITIONS = buildTransitions();

    private final BookingRepository bookingRepository;
    private final WorkerProfileRepository workerProfileRepository;
    private final CurrentUserService currentUserService;

    public BookingService(
            BookingRepository bookingRepository,
            WorkerProfileRepository workerProfileRepository,
            CurrentUserService currentUserService) {
        this.bookingRepository = bookingRepository;
        this.workerProfileRepository = workerProfileRepository;
        this.currentUserService = currentUserService;
    }

    @Transactional
    public BookingResponse createBooking(CreateBookingRequest request) {
        User customer = currentUserService.requireCurrentUser();
        if (customer.getRole() != Role.CUSTOMER) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only customers can create bookings");
        }

        WorkerProfile worker = workerProfileRepository.findById(request.getWorkerId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Worker not found"));

        if (worker.getAvailabilityStatus() != WorkerAvailabilityStatus.AVAILABLE) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Worker is not available");
        }

        if (worker.getSkillCategory() != request.getServiceCategory()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Service category does not match worker skill");
        }

        BigDecimal totalAmount = worker.getHourlyRate()
                .multiply(request.getEstimatedHours())
                .setScale(2, RoundingMode.HALF_UP);

        Booking booking = Booking.builder()
                .customer(customer)
                .worker(worker)
                .serviceCategory(request.getServiceCategory())
                .jobDescription(request.getJobDescription())
                .status(BookingStatus.PENDING)
                .totalAmount(totalAmount)
                .scheduledTime(request.getScheduledTime())
                .serviceTitle(request.getServiceTitle())
                .serviceAddress(request.getServiceAddress())
                .latitude(request.getLatitude())
                .longitude(request.getLongitude())
                .scheduledAt(request.getScheduledAt())
                .build();

        return toResponse(bookingRepository.save(booking));
    }

    @Transactional(readOnly = true)
    public List<BookingResponse> listBookings() {
        User currentUser = currentUserService.requireCurrentUser();
        List<Booking> bookings = switch (currentUser.getRole()) {
            case COOP_ADMIN -> bookingRepository.findAll();
            case CUSTOMER -> bookingRepository.findByCustomerId(currentUser.getId());
            case WORKER -> workerProfileRepository.findByUserId(currentUser.getId())
                    .map(profile -> bookingRepository.findByWorkerId(profile.getId()))
                    .orElse(List.of());
        };
        return bookings.stream().map(this::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public BookingResponse getBooking(Long id) {
        Booking booking = findBookingOrThrow(id);
        User currentUser = currentUserService.requireCurrentUser();
        assertParticipant(booking, currentUser);
        return toResponse(booking);
    }

    @Transactional
    public BookingResponse updateStatus(Long id, UpdateBookingStatusRequest request) {
        Booking booking = findBookingOrThrow(id);
        User currentUser = currentUserService.requireCurrentUser();
        assertParticipant(booking, currentUser);

        BookingStatus currentStatus = booking.getStatus();
        BookingStatus newStatus = request.getStatus();

        if (currentStatus == newStatus) {
            return toResponse(booking);
        }

        assertTransitionAllowed(booking, currentUser, currentStatus, newStatus);

        if (!ALLOWED_TRANSITIONS.getOrDefault(currentStatus, Set.of()).contains(newStatus)) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Invalid status transition from " + currentStatus + " to " + newStatus);
        }

        booking.setStatus(newStatus);
        if (newStatus == BookingStatus.COMPLETED) {
            booking.setCompletedAt(LocalDateTime.now());
        }

        return toResponse(bookingRepository.save(booking));
    }

    private void assertTransitionAllowed(
            Booking booking,
            User currentUser,
            BookingStatus from,
            BookingStatus to) {
        boolean isCustomer = booking.getCustomer().getId().equals(currentUser.getId());
        boolean isWorker = booking.getWorker().getUser().getId().equals(currentUser.getId());

        if (to == BookingStatus.ACCEPTED || to == BookingStatus.IN_PROGRESS || to == BookingStatus.COMPLETED) {
            if (!isWorker) {
                throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Worker authorization required for this status");
            }
        }

        if (to == BookingStatus.CANCELLED) {
            if (!isCustomer && !isWorker) {
                throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Not authorized to cancel this booking");
            }
        }

        if (to == BookingStatus.DISPUTED) {
            if (!isCustomer && !isWorker) {
                throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Not authorized to dispute this booking");
            }
        }
    }

    private void assertParticipant(Booking booking, User currentUser) {
        boolean isCustomer = booking.getCustomer().getId().equals(currentUser.getId());
        boolean isWorker = booking.getWorker().getUser().getId().equals(currentUser.getId());
        boolean isAdmin = currentUser.getRole() == Role.COOP_ADMIN;

        if (!isCustomer && !isWorker && !isAdmin) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Not authorized to access this booking");
        }
    }

    private Booking findBookingOrThrow(Long id) {
        return bookingRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Booking not found"));
    }

    private BookingResponse toResponse(Booking booking) {
        BookingResponse response = new BookingResponse(
                booking.getId(),
                booking.getCustomer().getId(),
                booking.getWorker().getId(),
                booking.getServiceCategory(),
                booking.getJobDescription(),
                booking.getStatus(),
                booking.getTotalAmount(),
                booking.getScheduledTime(),
                booking.getCreatedAt(),
                booking.getCompletedAt());
        response.setServiceTitle(booking.getServiceTitle());
        response.setServiceAddress(booking.getServiceAddress());
        response.setLatitude(booking.getLatitude());
        response.setLongitude(booking.getLongitude());
        response.setScheduledAt(booking.getScheduledAt());
        return response;
    }

    private static Map<BookingStatus, Set<BookingStatus>> buildTransitions() {
        Map<BookingStatus, Set<BookingStatus>> map = new EnumMap<>(BookingStatus.class);
        map.put(BookingStatus.PENDING, EnumSet.of(BookingStatus.ACCEPTED, BookingStatus.CANCELLED));
        map.put(BookingStatus.ACCEPTED, EnumSet.of(BookingStatus.IN_PROGRESS, BookingStatus.CANCELLED));
        map.put(BookingStatus.IN_PROGRESS, EnumSet.of(BookingStatus.COMPLETED, BookingStatus.DISPUTED));
        map.put(BookingStatus.COMPLETED, EnumSet.noneOf(BookingStatus.class));
        map.put(BookingStatus.CANCELLED, EnumSet.noneOf(BookingStatus.class));
        map.put(BookingStatus.DISPUTED, EnumSet.noneOf(BookingStatus.class));
        return map;
    }
}
