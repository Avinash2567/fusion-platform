package com.fusion.controller;

import com.fusion.dto.welfare.CreateWelfareClaimRequest;
import com.fusion.dto.welfare.ResolveWelfareClaimRequest;
import com.fusion.dto.welfare.WelfareClaimResponse;
import com.fusion.service.WelfareClaimService;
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
@RequestMapping("/api/v1/welfare-claims")
public class WelfareClaimController {

    private final WelfareClaimService welfareClaimService;

    public WelfareClaimController(WelfareClaimService welfareClaimService) {
        this.welfareClaimService = welfareClaimService;
    }

    @PostMapping
    public ResponseEntity<WelfareClaimResponse> create(@Valid @RequestBody CreateWelfareClaimRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(welfareClaimService.create(request));
    }

    @GetMapping("/my")
    public ResponseEntity<List<WelfareClaimResponse>> listMine() {
        return ResponseEntity.ok(welfareClaimService.listMine());
    }

    @GetMapping
    public ResponseEntity<List<WelfareClaimResponse>> listAll() {
        return ResponseEntity.ok(welfareClaimService.listAll());
    }

    @PutMapping("/{id}/resolve")
    public ResponseEntity<WelfareClaimResponse> resolve(
            @PathVariable Long id,
            @Valid @RequestBody ResolveWelfareClaimRequest request) {
        return ResponseEntity.ok(welfareClaimService.resolve(id, request));
    }
}
