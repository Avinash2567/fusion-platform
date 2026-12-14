package com.fusion.repository;

import com.fusion.entity.EscrowPayment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface EscrowPaymentRepository extends JpaRepository<EscrowPayment, Long> {
    Optional<EscrowPayment> findByBookingId(Long bookingId);

    List<EscrowPayment> findByBooking_Customer_Id(Long customerId);

    List<EscrowPayment> findByBooking_Worker_User_Id(Long workerUserId);
}
