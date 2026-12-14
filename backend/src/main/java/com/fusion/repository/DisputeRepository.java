package com.fusion.repository;

import com.fusion.entity.Dispute;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface DisputeRepository extends JpaRepository<Dispute, Long> {
    List<Dispute> findByBookingId(Long bookingId);

    List<Dispute> findByBooking_Customer_Id(Long customerId);

    List<Dispute> findByBooking_Worker_User_Id(Long workerUserId);
}
