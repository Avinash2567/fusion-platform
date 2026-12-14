package com.fusion.service;

import com.fusion.dto.certificate.CreateCertificateRequest;
import com.fusion.dto.certificate.VerifyCertificateRequest;
import com.fusion.dto.certificate.WorkerCertificateResponse;
import com.fusion.entity.User;
import com.fusion.entity.WorkerCertificate;
import com.fusion.entity.WorkerProfile;
import com.fusion.entity.enums.CertificateStatus;
import com.fusion.entity.enums.Role;
import com.fusion.repository.WorkerCertificateRepository;
import com.fusion.repository.WorkerProfileRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
public class WorkerCertificateService {

    private final WorkerCertificateRepository workerCertificateRepository;
    private final WorkerProfileRepository workerProfileRepository;
    private final CurrentUserService currentUserService;

    public WorkerCertificateService(
            WorkerCertificateRepository workerCertificateRepository,
            WorkerProfileRepository workerProfileRepository,
            CurrentUserService currentUserService) {
        this.workerCertificateRepository = workerCertificateRepository;
        this.workerProfileRepository = workerProfileRepository;
        this.currentUserService = currentUserService;
    }

    @Transactional
    public WorkerCertificateResponse create(CreateCertificateRequest request) {
        User currentUser = currentUserService.requireCurrentUser();
        if (currentUser.getRole() != Role.WORKER) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only workers can submit certificates");
        }
        WorkerProfile worker = workerProfileRepository.findByUserId(currentUser.getId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Worker profile not found"));
        WorkerCertificate certificate = WorkerCertificate.builder()
                .worker(worker)
                .title(request.getTitle().trim())
                .issuer(request.getIssuer().trim())
                .referenceCode(request.getReferenceCode().trim())
                .fileName(request.getFileName().trim())
                .status(CertificateStatus.PENDING)
                .build();
        return toResponse(workerCertificateRepository.save(certificate));
    }

    @Transactional(readOnly = true)
    public List<WorkerCertificateResponse> listForWorker(Long workerId) {
        User currentUser = currentUserService.requireCurrentUser();
        WorkerProfile worker;
        if (currentUser.getRole() == Role.COOP_ADMIN) {
            worker = workerProfileRepository.findById(workerId)
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Worker not found"));
        } else if (currentUser.getRole() == Role.WORKER) {
            worker = workerProfileRepository.findByUserId(currentUser.getId())
                    .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Worker profile not found"));
            if (!worker.getId().equals(workerId)) {
                throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Cannot view another worker's certificates");
            }
        } else {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only the owning worker or admins can view certificates");
        }
        return workerCertificateRepository.findByWorkerId(worker.getId()).stream().map(this::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public List<WorkerCertificateResponse> listPending() {
        requireAdmin();
        return workerCertificateRepository.findByStatus(CertificateStatus.PENDING).stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional
    public WorkerCertificateResponse verify(Long id, VerifyCertificateRequest request) {
        requireAdmin();
        if (request.getStatus() == CertificateStatus.PENDING) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Verify with VERIFIED or REJECTED");
        }
        WorkerCertificate certificate = workerCertificateRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Certificate not found"));
        certificate.setStatus(request.getStatus());
        return toResponse(workerCertificateRepository.save(certificate));
    }

    private void requireAdmin() {
        User currentUser = currentUserService.requireCurrentUser();
        if (currentUser.getRole() != Role.COOP_ADMIN) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only coop admins can review certificates");
        }
    }

    private WorkerCertificateResponse toResponse(WorkerCertificate certificate) {
        return new WorkerCertificateResponse(
                certificate.getId(),
                certificate.getWorker().getId(),
                certificate.getWorker().getUser().getFullName(),
                certificate.getTitle(),
                certificate.getIssuer(),
                certificate.getReferenceCode(),
                certificate.getFileName(),
                certificate.getStatus(),
                certificate.getCreatedAt());
    }
}
