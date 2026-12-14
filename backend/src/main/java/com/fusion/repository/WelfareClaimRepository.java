package com.fusion.repository;

import com.fusion.entity.WelfareClaim;
import com.fusion.entity.enums.WelfareClaimStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface WelfareClaimRepository extends JpaRepository<WelfareClaim, Long> {
    List<WelfareClaim> findByWorkerId(Long workerId);

    List<WelfareClaim> findByStatus(WelfareClaimStatus status);

    long countByStatus(WelfareClaimStatus status);
}
