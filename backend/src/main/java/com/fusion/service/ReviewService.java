package com.fusion.service;

import com.fusion.dto.review.CreateReviewRequest;
import com.fusion.dto.review.ReviewResponse;
import com.fusion.entity.Booking;
import com.fusion.entity.Review;
import com.fusion.entity.User;
import com.fusion.entity.WorkerProfile;
import com.fusion.entity.enums.BookingStatus;
import com.fusion.entity.enums.Role;
import com.fusion.repository.BookingRepository;
import com.fusion.repository.ReviewRepository;
import com.fusion.repository.WorkerProfileRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
public class ReviewService {

    private final ReviewRepository reviewRepository;
    private final BookingRepository bookingRepository;
    private final WorkerProfileRepository workerProfileRepository;
    private final CurrentUserService currentUserService;

    public ReviewService(
            ReviewRepository reviewRepository,
            BookingRepository bookingRepository,
            WorkerProfileRepository workerProfileRepository,
            CurrentUserService currentUserService) {
        this.reviewRepository = reviewRepository;
        this.bookingRepository = bookingRepository;
        this.workerProfileRepository = workerProfileRepository;
        this.currentUserService = currentUserService;
    }

    @Transactional
    public ReviewResponse create(CreateReviewRequest request) {
        User customer = currentUserService.requireCurrentUser();
        if (customer.getRole() != Role.CUSTOMER) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only customers can write reviews");
        }

        Booking booking = bookingRepository.findById(request.getBookingId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Booking not found"));
        if (!booking.getCustomer().getId().equals(customer.getId())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "You can only review your own booking");
        }
        if (booking.getStatus() != BookingStatus.COMPLETED) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Only completed bookings can be reviewed");
        }
        if (reviewRepository.existsByBookingId(booking.getId())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "This booking already has a review");
        }

        String comment = request.getComment() == null ? "" : request.getComment().trim();
        Review review = Review.builder()
                .booking(booking)
                .worker(booking.getWorker())
                .customer(customer)
                .rating(request.getRating())
                .comment(comment)
                .build();
        return toResponse(reviewRepository.save(review));
    }

    @Transactional(readOnly = true)
    public List<ReviewResponse> listForWorker(Long workerId) {
        currentUserService.requireCurrentUser();
        WorkerProfile worker = workerProfileRepository.findById(workerId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Worker not found"));
        return reviewRepository.findByWorkerId(worker.getId()).stream().map(this::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public List<ReviewResponse> listMine() {
        User currentUser = currentUserService.requireCurrentUser();
        if (currentUser.getRole() == Role.CUSTOMER) {
            return reviewRepository.findByCustomerId(currentUser.getId()).stream().map(this::toResponse).toList();
        }
        if (currentUser.getRole() == Role.WORKER) {
            return workerProfileRepository.findByUserId(currentUser.getId())
                    .map(profile -> reviewRepository.findByWorkerId(profile.getId()))
                    .orElse(List.of())
                    .stream()
                    .map(this::toResponse)
                    .toList();
        }
        throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only customers and workers can view their reviews");
    }

    private ReviewResponse toResponse(Review review) {
        return new ReviewResponse(
                review.getId(),
                review.getBooking().getId(),
                review.getWorker().getId(),
                review.getCustomer().getId(),
                review.getCustomer().getFullName(),
                review.getRating(),
                review.getComment(),
                review.getCreatedAt());
    }
}
