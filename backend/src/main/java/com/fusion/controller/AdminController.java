package com.fusion.controller;

import com.fusion.dto.admin.AdminOverviewResponse;
import com.fusion.dto.policy.PlatformPolicyRequest;
import com.fusion.dto.policy.PlatformPolicyResponse;
import com.fusion.service.AdminService;
import com.fusion.service.PlatformPolicyService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/admin")
public class AdminController {

    private final AdminService adminService;
    private final PlatformPolicyService platformPolicyService;

    public AdminController(AdminService adminService, PlatformPolicyService platformPolicyService) {
        this.adminService = adminService;
        this.platformPolicyService = platformPolicyService;
    }

    @GetMapping("/overview")
    public ResponseEntity<AdminOverviewResponse> overview() {
        return ResponseEntity.ok(adminService.overview());
    }

    @GetMapping("/policies")
    public ResponseEntity<PlatformPolicyResponse> getPolicies() {
        return ResponseEntity.ok(platformPolicyService.getPolicy());
    }

    @PutMapping("/policies")
    public ResponseEntity<PlatformPolicyResponse> updatePolicies(@Valid @RequestBody PlatformPolicyRequest request) {
        return ResponseEntity.ok(platformPolicyService.update(request));
    }
}
