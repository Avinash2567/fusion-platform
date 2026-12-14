package com.fusion.repository;

import com.fusion.entity.WorkerCertificate;
import com.fusion.entity.enums.CertificateStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface WorkerCertificateRepository extends JpaRepository<WorkerCertificate, Long> {
    List<WorkerCertificate> findByWorkerId(Long workerId);

    List<WorkerCertificate> findByStatus(CertificateStatus status);

    long countByStatus(CertificateStatus status);
}
