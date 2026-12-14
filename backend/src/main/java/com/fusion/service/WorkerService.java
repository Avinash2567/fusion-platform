package com.fusion.service;

import com.fusion.dto.worker.UpdateWorkerAvailabilityRequest;
import com.fusion.dto.worker.UpdateWorkerProfileRequest;
import com.fusion.dto.worker.WorkerResponse;
import com.fusion.entity.User;
import com.fusion.entity.WorkerProfile;
import com.fusion.entity.enums.Role;
import com.fusion.repository.WorkerProfileRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@Service
public class WorkerService {

    private final WorkerProfileRepository workerProfileRepository;
    private final CurrentUserService currentUserService;

    public WorkerService(WorkerProfileRepository workerProfileRepository, CurrentUserService currentUserService) {
        this.workerProfileRepository = workerProfileRepository;
        this.currentUserService = currentUserService;
    }

    @Transactional(readOnly = true)
    public List<WorkerResponse> listWorkers() {
        return workerProfileRepository.findAll().stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public WorkerResponse getWorker(Long id) {
        WorkerProfile profile = workerProfileRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Worker not found"));
        return toResponse(profile);
    }

    @Transactional
    public WorkerResponse updateAvailability(Long workerId, UpdateWorkerAvailabilityRequest request) {
        User currentUser = currentUserService.requireCurrentUser();
        if (currentUser.getRole() != Role.WORKER) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only workers can update availability");
        }

        WorkerProfile profile = workerProfileRepository.findById(workerId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Worker not found"));

        if (!profile.getUser().getId().equals(currentUser.getId())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Cannot update another worker's availability");
        }

        profile.setAvailabilityStatus(request.getAvailabilityStatus());
        return toResponse(workerProfileRepository.save(profile));
    }

    @Transactional
    public WorkerResponse updateProfile(Long workerId, UpdateWorkerProfileRequest request) {
        User currentUser = currentUserService.requireCurrentUser();
        WorkerProfile profile = workerProfileRepository.findById(workerId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Worker not found"));

        boolean isAdmin = currentUser.getRole() == Role.COOP_ADMIN;
        boolean isOwner = currentUser.getRole() == Role.WORKER
                && profile.getUser().getId().equals(currentUser.getId());
        if (!isAdmin && !isOwner) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Cannot update this worker profile");
        }

        if (request.getSkillCategory() != null) {
            profile.setSkillCategory(request.getSkillCategory());
        }
        if (request.getHourlyRate() != null) {
            profile.setHourlyRate(request.getHourlyRate());
        }
        if (request.getExperienceYears() != null) {
            profile.setExperienceYears(request.getExperienceYears());
        }
        if (request.getServiceArea() != null && !request.getServiceArea().isBlank()) {
            profile.setServiceArea(request.getServiceArea());
        }
        return toResponse(workerProfileRepository.save(profile));
    }

    private WorkerResponse toResponse(WorkerProfile profile) {
        return new WorkerResponse(
                profile.getId(),
                profile.getUser().getId(),
                profile.getUser().getFullName(),
                profile.getSkillCategory(),
                profile.getHourlyRate(),
                profile.getAvailabilityStatus(),
                profile.getRating(),
                profile.getExperienceYears(),
                profile.getServiceArea());
    }
}
