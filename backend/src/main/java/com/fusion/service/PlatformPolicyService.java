package com.fusion.service;

import com.fusion.dto.policy.PlatformPolicyRequest;
import com.fusion.dto.policy.PlatformPolicyResponse;
import com.fusion.entity.PlatformPolicy;
import com.fusion.entity.User;
import com.fusion.entity.enums.Role;
import com.fusion.repository.PlatformPolicyRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;

@Service
public class PlatformPolicyService {

    private final PlatformPolicyRepository platformPolicyRepository;
    private final CurrentUserService currentUserService;

    public PlatformPolicyService(
            PlatformPolicyRepository platformPolicyRepository,
            CurrentUserService currentUserService) {
        this.platformPolicyRepository = platformPolicyRepository;
        this.currentUserService = currentUserService;
    }

    @Transactional
    public PlatformPolicyResponse getPolicy() {
        requireAdmin();
        return toResponse(currentOrDefault());
    }

    @Transactional
    public PlatformPolicyResponse update(PlatformPolicyRequest request) {
        requireAdmin();
        PlatformPolicy policy = currentOrDefault();
        policy.setPlatformFeePercent(request.getPlatformFeePercent());
        policy.setWorkerPayoutPercent(request.getWorkerPayoutPercent());
        policy.setWelfarePoolPercent(request.getWelfarePoolPercent());
        policy.setEscrowAutoReleaseHours(request.getEscrowAutoReleaseHours());
        policy.setDisputeWindowDays(request.getDisputeWindowDays());
        policy.setWorkerSelfSignupEnabled(request.getWorkerSelfSignupEnabled());
        policy.setAiFallbackEnabled(request.getAiFallbackEnabled());
        return toResponse(platformPolicyRepository.save(policy));
    }

    @Transactional
    public PlatformPolicy currentOrDefault() {
        return platformPolicyRepository.findFirstByOrderByIdAsc().orElseGet(this::saveDefault);
    }

    private PlatformPolicy saveDefault() {
        return platformPolicyRepository.save(PlatformPolicy.builder()
                .platformFeePercent(new BigDecimal("10.00"))
                .workerPayoutPercent(new BigDecimal("90.00"))
                .welfarePoolPercent(new BigDecimal("2.00"))
                .escrowAutoReleaseHours(48)
                .disputeWindowDays(7)
                .workerSelfSignupEnabled(true)
                .aiFallbackEnabled(true)
                .build());
    }

    private void requireAdmin() {
        User currentUser = currentUserService.requireCurrentUser();
        if (currentUser.getRole() != Role.COOP_ADMIN) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only coop admins can manage policies");
        }
    }

    private PlatformPolicyResponse toResponse(PlatformPolicy policy) {
        return new PlatformPolicyResponse(
                policy.getId(),
                policy.getPlatformFeePercent(),
                policy.getWorkerPayoutPercent(),
                policy.getWelfarePoolPercent(),
                policy.getEscrowAutoReleaseHours(),
                policy.getDisputeWindowDays(),
                policy.getWorkerSelfSignupEnabled(),
                policy.getAiFallbackEnabled());
    }
}
