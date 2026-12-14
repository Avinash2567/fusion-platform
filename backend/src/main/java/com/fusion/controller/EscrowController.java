package com.fusion.controller;

import com.fusion.dto.escrow.CreateEscrowRequest;
import com.fusion.dto.escrow.EscrowResponse;
import com.fusion.service.EscrowService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/payments")
public class EscrowController {

    private final EscrowService escrowService;

    public EscrowController(EscrowService escrowService) {
        this.escrowService = escrowService;
    }

    @GetMapping
    public ResponseEntity<List<EscrowResponse>> listPayments() {
        return ResponseEntity.ok(escrowService.listPayments());
    }

    @PostMapping("/escrow")
    public ResponseEntity<EscrowResponse> createEscrow(@Valid @RequestBody CreateEscrowRequest request) {
        EscrowResponse response = escrowService.createEscrow(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @PostMapping("/{bookingId}/release")
    public ResponseEntity<EscrowResponse> releaseEscrow(@PathVariable Long bookingId) {
        return ResponseEntity.ok(escrowService.releaseEscrow(bookingId));
    }

    @PostMapping("/{bookingId}/refund")
    public ResponseEntity<EscrowResponse> refundEscrow(@PathVariable Long bookingId) {
        return ResponseEntity.ok(escrowService.refundEscrow(bookingId));
    }
}
