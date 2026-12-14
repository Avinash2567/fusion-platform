package com.fusion.controller;

import com.fusion.dto.certificate.CreateCertificateRequest;
import com.fusion.dto.certificate.VerifyCertificateRequest;
import com.fusion.dto.certificate.WorkerCertificateResponse;
import com.fusion.service.WorkerCertificateService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/v1/certificates")
public class WorkerCertificateController {

    private final WorkerCertificateService workerCertificateService;

    public WorkerCertificateController(WorkerCertificateService workerCertificateService) {
        this.workerCertificateService = workerCertificateService;
    }

    @PostMapping
    public ResponseEntity<WorkerCertificateResponse> create(@Valid @RequestBody CreateCertificateRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(workerCertificateService.create(request));
    }

    @GetMapping("/worker/{workerId}")
    public ResponseEntity<List<WorkerCertificateResponse>> listForWorker(@PathVariable Long workerId) {
        return ResponseEntity.ok(workerCertificateService.listForWorker(workerId));
    }

    @GetMapping("/pending")
    public ResponseEntity<List<WorkerCertificateResponse>> listPending() {
        return ResponseEntity.ok(workerCertificateService.listPending());
    }

    @PutMapping("/{id}/verify")
    public ResponseEntity<WorkerCertificateResponse> verify(
            @PathVariable Long id,
            @Valid @RequestBody VerifyCertificateRequest request) {
        return ResponseEntity.ok(workerCertificateService.verify(id, request));
    }
}
