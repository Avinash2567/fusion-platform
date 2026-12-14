package com.fusion.service;

import com.fusion.dto.admin.AdminOverviewResponse;
import com.fusion.entity.EscrowPayment;
import com.fusion.entity.PlatformPolicy;
import com.fusion.entity.User;
import com.fusion.entity.enums.CertificateStatus;
import com.fusion.entity.enums.DisputeStatus;
import com.fusion.entity.enums.Role;
import com.fusion.entity.enums.WelfareClaimStatus;
import com.fusion.repository.BookingRepository;
import com.fusion.repository.DisputeRepository;
import com.fusion.repository.EscrowPaymentRepository;
import com.fusion.repository.PlatformPolicyRepository;
import com.fusion.repository.UserRepository;
import com.fusion.repository.WelfareClaimRepository;
import com.fusion.repository.WorkerCertificateRepository;
import com.fusion.repository.WorkerProfileRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.math.RoundingMode;

@Service
public class AdminService {

    private final UserRepository userRepository;
    private final WorkerProfileRepository workerProfileRepository;
    private final BookingRepository bookingRepository;
    private final DisputeRepository disputeRepository;
    private final EscrowPaymentRepository escrowPaymentRepository;
    private final WelfareClaimRepository welfareClaimRepository;
    private final WorkerCertificateRepository workerCertificateRepository;
    private final PlatformPolicyRepository platformPolicyRepository;
    private final CurrentUserService currentUserService;

    public AdminService(
            UserRepository userRepository,
            WorkerProfileRepository workerProfileRepository,
            BookingRepository bookingRepository,
            DisputeRepository disputeRepository,
            EscrowPaymentRepository escrowPaymentRepository,
            WelfareClaimRepository welfareClaimRepository,
            WorkerCertificateRepository workerCertificateRepository,
            PlatformPolicyRepository platformPolicyRepository,
            CurrentUserService currentUserService) {
        this.userRepository = userRepository;
        this.workerProfileRepository = workerProfileRepository;
        this.bookingRepository = bookingRepository;
        this.disputeRepository = disputeRepository;
        this.escrowPaymentRepository = escrowPaymentRepository;
        this.welfareClaimRepository = welfareClaimRepository;
        this.workerCertificateRepository = workerCertificateRepository;
        this.platformPolicyRepository = platformPolicyRepository;
        this.currentUserService = currentUserService;
    }

    @Transactional(readOnly = true)
    public AdminOverviewResponse overview() {
        requireAdmin();
        var users = userRepository.findAll();
        long workerCount = users.stream().filter(user -> user.getRole() == Role.WORKER).count();
        long customerCount = users.stream().filter(user -> user.getRole() == Role.CUSTOMER).count();
        long openDisputes = disputeRepository.findAll().stream()
                .filter(dispute -> dispute.getStatus() == DisputeStatus.OPEN)
                .count();
        BigDecimal escrowTotal = escrowPaymentRepository.findAll().stream()
                .map(EscrowPayment::getAmount)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        PlatformPolicy policy = platformPolicyRepository.findFirstByOrderByIdAsc().orElse(null);
        BigDecimal workerPercent = policy == null ? new BigDecimal("90") : policy.getWorkerPayoutPercent();
        BigDecimal coopPercent = policy == null ? new BigDecimal("10") : policy.getPlatformFeePercent();
        BigDecimal workerShare = share(escrowTotal, workerPercent);
        BigDecimal coopShare = share(escrowTotal, coopPercent);

        AdminOverviewResponse response = new AdminOverviewResponse();
        response.setUserCount(users.size());
        response.setWorkerCount(workerCount);
        response.setCustomerCount(customerCount);
        response.setBookingCount(bookingRepository.count());
        response.setOpenDisputes(openDisputes);
        response.setEscrowTotal(escrowTotal);
        response.setWorkerShare(workerShare);
        response.setCoopShare(coopShare);
        response.setPendingWelfareClaims(welfareClaimRepository.countByStatus(WelfareClaimStatus.PENDING));
        response.setPendingCertificates(workerCertificateRepository.countByStatus(CertificateStatus.PENDING));
        response.setWorkers(workerProfileRepository.findAll().stream()
                .map(profile -> new AdminOverviewResponse.WorkerSummary(
                        profile.getId(),
                        profile.getUser().getId(),
                        profile.getUser().getFullName(),
                        profile.getUser().getEmail(),
                        profile.getSkillCategory()))
                .toList());
        response.setCustomers(users.stream()
                .filter(user -> user.getRole() == Role.CUSTOMER)
                .map(user -> new AdminOverviewResponse.CustomerSummary(
                        user.getId(),
                        user.getFullName(),
                        user.getEmail(),
                        user.getPhone()))
                .toList());
        return response;
    }

    private BigDecimal share(BigDecimal total, BigDecimal percent) {
        if (percent == null) {
            return BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
        }
        return total.multiply(percent).divide(new BigDecimal("100"), 2, RoundingMode.HALF_UP);
    }

    private void requireAdmin() {
        User currentUser = currentUserService.requireCurrentUser();
        if (currentUser.getRole() != Role.COOP_ADMIN) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only coop admins can view the overview");
        }
    }
}
