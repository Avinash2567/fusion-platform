package com.fusion.service;

import com.fusion.dto.escrow.CreateEscrowRequest;
import com.fusion.dto.escrow.EscrowResponse;
import com.fusion.entity.Booking;
import com.fusion.entity.EscrowPayment;
import com.fusion.entity.User;
import com.fusion.entity.enums.EscrowStatus;
import com.fusion.repository.BookingRepository;
import com.fusion.repository.EscrowPaymentRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class EscrowServiceTest {

    @Mock
    private EscrowPaymentRepository escrowPaymentRepository;

    @Mock
    private BookingRepository bookingRepository;

    @Mock
    private CurrentUserService currentUserService;

    @InjectMocks
    private EscrowService escrowService;

    private User customer;
    private Booking booking;

    @BeforeEach
    void setUp() {
        customer = new User();
        customer.setId(1L);

        booking = new Booking();
        booking.setId(10L);
        booking.setCustomer(customer);
    }

    @Test
    void createEscrow_Success() {
        CreateEscrowRequest request = new CreateEscrowRequest(10L, BigDecimal.TEN);

        when(currentUserService.requireCurrentUser()).thenReturn(customer);
        when(bookingRepository.findById(10L)).thenReturn(Optional.of(booking));
        when(escrowPaymentRepository.findByBookingId(10L)).thenReturn(Optional.empty());
        when(escrowPaymentRepository.save(any(EscrowPayment.class))).thenAnswer(i -> {
            EscrowPayment e = i.getArgument(0);
            e.setId(100L);
            return e;
        });

        EscrowResponse response = escrowService.createEscrow(request);

        assertThat(response.getId()).isEqualTo(100L);
        assertThat(response.getStatus()).isEqualTo(EscrowStatus.HELD);
        verify(escrowPaymentRepository).save(any(EscrowPayment.class));
    }

    @Test
    void createEscrow_FailsIfNotCustomer() {
        CreateEscrowRequest request = new CreateEscrowRequest(10L, BigDecimal.TEN);
        User otherUser = new User();
        otherUser.setId(2L);

        when(currentUserService.requireCurrentUser()).thenReturn(otherUser);
        when(bookingRepository.findById(10L)).thenReturn(Optional.of(booking));

        assertThatThrownBy(() -> escrowService.createEscrow(request))
                .isInstanceOf(ResponseStatusException.class)
                .hasMessageContaining("Only the customer can create an escrow");
    }

    @Test
    void createEscrow_FailsIfDuplicate() {
        CreateEscrowRequest request = new CreateEscrowRequest(10L, BigDecimal.TEN);

        when(currentUserService.requireCurrentUser()).thenReturn(customer);
        when(bookingRepository.findById(10L)).thenReturn(Optional.of(booking));
        when(escrowPaymentRepository.findByBookingId(10L)).thenReturn(Optional.of(new EscrowPayment()));

        assertThatThrownBy(() -> escrowService.createEscrow(request))
                .isInstanceOf(ResponseStatusException.class)
                .hasMessageContaining("Escrow already exists");
    }

    @Test
    void releaseEscrow_FailsIfAlreadyFinalized() {
        EscrowPayment escrow = new EscrowPayment();
        escrow.setStatus(EscrowStatus.RELEASED_TO_WORKER);

        when(escrowPaymentRepository.findByBookingId(10L)).thenReturn(Optional.of(escrow));

        assertThatThrownBy(() -> escrowService.releaseEscrow(10L))
                .isInstanceOf(ResponseStatusException.class)
                .hasMessageContaining("already finalized");
    }

    @Test
    void refundEscrow_FailsIfAlreadyFinalized() {
        EscrowPayment escrow = new EscrowPayment();
        escrow.setStatus(EscrowStatus.REFUNDED);

        when(escrowPaymentRepository.findByBookingId(10L)).thenReturn(Optional.of(escrow));

        assertThatThrownBy(() -> escrowService.refundEscrow(10L))
                .isInstanceOf(ResponseStatusException.class)
                .hasMessageContaining("already finalized");
    }
}
