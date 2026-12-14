package com.fusion.controller;

import com.fusion.dto.worker.UpdateWorkerAvailabilityRequest;
import com.fusion.dto.worker.UpdateWorkerProfileRequest;
import com.fusion.dto.worker.WorkerResponse;
import com.fusion.service.WorkerService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/v1/workers")
public class WorkerController {

    private final WorkerService workerService;

    public WorkerController(WorkerService workerService) {
        this.workerService = workerService;
    }

    @GetMapping
    public ResponseEntity<List<WorkerResponse>> listWorkers() {
        return ResponseEntity.ok(workerService.listWorkers());
    }

    @GetMapping("/{id}")
    public ResponseEntity<WorkerResponse> getWorker(@PathVariable Long id) {
        return ResponseEntity.ok(workerService.getWorker(id));
    }

    @PutMapping("/{id}/availability")
    public ResponseEntity<WorkerResponse> updateAvailability(
            @PathVariable Long id,
            @Valid @RequestBody UpdateWorkerAvailabilityRequest request) {
        return ResponseEntity.ok(workerService.updateAvailability(id, request));
    }

    @PutMapping("/{id}/profile")
    public ResponseEntity<WorkerResponse> updateProfile(
            @PathVariable Long id,
            @Valid @RequestBody UpdateWorkerProfileRequest request) {
        return ResponseEntity.ok(workerService.updateProfile(id, request));
    }
}
