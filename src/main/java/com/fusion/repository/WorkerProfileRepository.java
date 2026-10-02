package com.fusion.repository;

import com.fusion.entity.WorkerProfile;
import com.fusion.entity.enums.WorkerAvailabilityStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface WorkerProfileRepository extends JpaRepository<WorkerProfile, Long> {
    Optional<WorkerProfile> findByUserId(Long userId);
    List<WorkerProfile> findByAvailabilityStatus(WorkerAvailabilityStatus availabilityStatus);
}
