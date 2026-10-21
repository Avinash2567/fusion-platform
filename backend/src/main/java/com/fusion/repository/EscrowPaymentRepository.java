package com.fusion.repository;

import com.fusion.entity.EscrowPayment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface EscrowPaymentRepository extends JpaRepository<EscrowPayment, Long> {
    Optional<EscrowPayment> findByBookingId(Long bookingId);
}
