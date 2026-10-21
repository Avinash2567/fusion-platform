package com.fusion.service;

import com.fusion.dto.dispute.CreateDisputeRequest;
import com.fusion.dto.dispute.DisputeResponse;
import com.fusion.dto.dispute.ResolveDisputeRequest;
import com.fusion.entity.Booking;
import com.fusion.entity.Dispute;
import com.fusion.entity.User;
import com.fusion.entity.WorkerProfile;
import com.fusion.entity.enums.DisputeStatus;
import com.fusion.entity.enums.Role;
import com.fusion.repository.BookingRepository;
import com.fusion.repository.DisputeRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class DisputeServiceTest {

    @Mock
    private DisputeRepository disputeRepository;

    @Mock
    private BookingRepository bookingRepository;

    @Mock
    private CurrentUserService currentUserService;

    @InjectMocks
    private DisputeService disputeService;

    private User customer;
    private User workerUser;
    private Booking booking;

    @BeforeEach
    void setUp() {
        customer = new User();
        customer.setId(1L);

        workerUser = new User();
        workerUser.setId(2L);

        WorkerProfile worker = new WorkerProfile();
        worker.setId(1L);
        worker.setUser(workerUser);

        booking = new Booking();
        booking.setId(10L);
        booking.setCustomer(customer);
        booking.setWorker(worker);
    }

    @Test
    void createDispute_Success_ByCustomer() {
        CreateDisputeRequest request = new CreateDisputeRequest(10L, "Reason", "Desc");

        when(currentUserService.requireCurrentUser()).thenReturn(customer);
        when(bookingRepository.findById(10L)).thenReturn(Optional.of(booking));
        when(disputeRepository.findByBookingId(10L)).thenReturn(List.of());
        when(disputeRepository.save(any(Dispute.class))).thenAnswer(i -> {
            Dispute d = i.getArgument(0);
            d.setId(100L);
            return d;
        });

        DisputeResponse response = disputeService.createDispute(request);

        assertThat(response.getId()).isEqualTo(100L);
        assertThat(response.getStatus()).isEqualTo(DisputeStatus.OPEN);
        verify(disputeRepository).save(any(Dispute.class));
    }

    @Test
    void createDispute_FailsIfUnauthorizedUser() {
        CreateDisputeRequest request = new CreateDisputeRequest(10L, "Reason", "Desc");
        User otherUser = new User();
        otherUser.setId(99L);

        when(currentUserService.requireCurrentUser()).thenReturn(otherUser);
        when(bookingRepository.findById(10L)).thenReturn(Optional.of(booking));

        assertThatThrownBy(() -> disputeService.createDispute(request))
                .isInstanceOf(ResponseStatusException.class)
                .hasMessageContaining("Only involved customer or worker can raise a dispute");
    }

    @Test
    void createDispute_FailsIfActiveDisputeExists() {
        CreateDisputeRequest request = new CreateDisputeRequest(10L, "Reason", "Desc");

        Dispute existing = new Dispute();
        existing.setStatus(DisputeStatus.OPEN);

        when(currentUserService.requireCurrentUser()).thenReturn(customer);
        when(bookingRepository.findById(10L)).thenReturn(Optional.of(booking));
        when(disputeRepository.findByBookingId(10L)).thenReturn(List.of(existing));

        assertThatThrownBy(() -> disputeService.createDispute(request))
                .isInstanceOf(ResponseStatusException.class)
                .hasMessageContaining("active dispute already exists");
    }

    @Test
    void resolveDispute_Success_ByAdmin() {
        User admin = new User();
        admin.setId(3L);
        admin.setRole(Role.COOP_ADMIN);

        Dispute dispute = new Dispute();
        dispute.setId(100L);
        dispute.setStatus(DisputeStatus.OPEN);
        dispute.setBooking(booking);
        dispute.setRaisedBy(customer);

        ResolveDisputeRequest request = new ResolveDisputeRequest("Resolved", "Notes");

        when(currentUserService.requireCurrentUser()).thenReturn(admin);
        when(disputeRepository.findById(100L)).thenReturn(Optional.of(dispute));
        when(disputeRepository.save(any(Dispute.class))).thenAnswer(i -> i.getArgument(0));

        DisputeResponse response = disputeService.resolveDispute(100L, request);

        assertThat(response.getStatus()).isEqualTo(DisputeStatus.RESOLVED);
        assertThat(response.getResolution()).isEqualTo("Resolved");
    }

    @Test
    void resolveDispute_FailsIfNotAdmin() {
        Dispute dispute = new Dispute();
        dispute.setId(100L);

        ResolveDisputeRequest request = new ResolveDisputeRequest("Resolved", "Notes");

        when(currentUserService.requireCurrentUser()).thenReturn(customer);
        when(disputeRepository.findById(100L)).thenReturn(Optional.of(dispute));

        assertThatThrownBy(() -> disputeService.resolveDispute(100L, request))
                .isInstanceOf(ResponseStatusException.class)
                .hasMessageContaining("Only admins can resolve disputes");
    }
}
