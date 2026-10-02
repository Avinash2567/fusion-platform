package com.fusion.controller;

import com.fusion.dto.coop.EquityDashboardResponse;
import com.fusion.dto.coop.EquityTransactionResponse;
import com.fusion.service.EquityService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/coop")
public class EquityController {

    private final EquityService equityService;

    public EquityController(EquityService equityService) {
        this.equityService = equityService;
    }

    @GetMapping("/equity-dashboard/{workerId}")
    public ResponseEntity<EquityDashboardResponse> getDashboard(@PathVariable Long workerId) {
        return ResponseEntity.ok(equityService.getDashboard(workerId));
    }

    @GetMapping("/equity-transactions/{workerId}")
    public ResponseEntity<List<EquityTransactionResponse>> getTransactions(@PathVariable Long workerId) {
        return ResponseEntity.ok(equityService.getTransactions(workerId));
    }
}
