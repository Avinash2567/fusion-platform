package com.fusion.service;

import com.fusion.dto.welfare.CreateWelfareClaimRequest;
import com.fusion.dto.welfare.ResolveWelfareClaimRequest;
import com.fusion.dto.welfare.WelfareClaimResponse;
import com.fusion.entity.User;
import com.fusion.entity.WelfareClaim;
import com.fusion.entity.WorkerProfile;
import com.fusion.entity.enums.Role;
import com.fusion.entity.enums.WelfareClaimStatus;
import com.fusion.repository.WelfareClaimRepository;
import com.fusion.repository.WorkerProfileRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.time.LocalDateTime;
import java.util.List;

@Service
public class WelfareClaimService {

    private final WelfareClaimRepository welfareClaimRepository;
    private final WorkerProfileRepository workerProfileRepository;
    private final CurrentUserService currentUserService;

    public WelfareClaimService(
            WelfareClaimRepository welfareClaimRepository,
            WorkerProfileRepository workerProfileRepository,
            CurrentUserService currentUserService) {
        this.welfareClaimRepository = welfareClaimRepository;
        this.workerProfileRepository = workerProfileRepository;
        this.currentUserService = currentUserService;
    }

    @Transactional
    public WelfareClaimResponse create(CreateWelfareClaimRequest request) {
        WorkerProfile worker = requireWorkerProfile();
        WelfareClaim claim = WelfareClaim.builder()
                .worker(worker)
                .claimType(request.getClaimType())
                .amount(request.getAmount())
                .description(request.getDescription().trim())
                .status(WelfareClaimStatus.PENDING)
                .build();
        return toResponse(welfareClaimRepository.save(claim));
    }

    @Transactional(readOnly = true)
    public List<WelfareClaimResponse> listMine() {
        WorkerProfile worker = requireWorkerProfile();
        return welfareClaimRepository.findByWorkerId(worker.getId()).stream().map(this::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public List<WelfareClaimResponse> listAll() {
        requireAdmin();
        return welfareClaimRepository.findAll().stream().map(this::toResponse).toList();
    }

    @Transactional
    public WelfareClaimResponse resolve(Long id, ResolveWelfareClaimRequest request) {
        requireAdmin();
        if (request.getStatus() == WelfareClaimStatus.PENDING) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Resolve with APPROVED or REJECTED");
        }
        WelfareClaim claim = welfareClaimRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Welfare claim not found"));
        claim.setStatus(request.getStatus());
        claim.setAdminNote(request.getAdminNote());
        claim.setResolvedAt(LocalDateTime.now());
        return toResponse(welfareClaimRepository.save(claim));
    }

    private WorkerProfile requireWorkerProfile() {
        User currentUser = currentUserService.requireCurrentUser();
        if (currentUser.getRole() != Role.WORKER) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only workers can access welfare claims");
        }
        return workerProfileRepository.findByUserId(currentUser.getId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Worker profile not found"));
    }

    private void requireAdmin() {
        User currentUser = currentUserService.requireCurrentUser();
        if (currentUser.getRole() != Role.COOP_ADMIN) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only coop admins can review welfare claims");
        }
    }

    private WelfareClaimResponse toResponse(WelfareClaim claim) {
        return new WelfareClaimResponse(
                claim.getId(),
                claim.getWorker().getId(),
                claim.getWorker().getUser().getFullName(),
                claim.getClaimType(),
                claim.getAmount(),
                claim.getDescription(),
                claim.getStatus(),
                claim.getAdminNote(),
                claim.getCreatedAt(),
                claim.getResolvedAt());
    }
}
