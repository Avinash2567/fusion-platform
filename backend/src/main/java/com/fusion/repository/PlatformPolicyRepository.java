package com.fusion.repository;

import com.fusion.entity.PlatformPolicy;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface PlatformPolicyRepository extends JpaRepository<PlatformPolicy, Long> {
    Optional<PlatformPolicy> findFirstByOrderByIdAsc();
}
