package com.fusion.service;

import com.fusion.dto.coop.EquityDashboardResponse;
import com.fusion.dto.coop.EquityTransactionResponse;
import com.fusion.entity.EquityTransaction;
import com.fusion.entity.User;
import com.fusion.entity.WorkerProfile;
import com.fusion.entity.enums.EquityTransactionType;
import com.fusion.entity.enums.Role;
import com.fusion.repository.EquityTransactionRepository;
import com.fusion.repository.WorkerProfileRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.util.List;

@Service
public class EquityService {

    private final EquityTransactionRepository equityTransactionRepository;
    private final WorkerProfileRepository workerProfileRepository;
    private final CurrentUserService currentUserService;

    public EquityService(
            EquityTransactionRepository equityTransactionRepository,
            WorkerProfileRepository workerProfileRepository,
            CurrentUserService currentUserService) {
        this.equityTransactionRepository = equityTransactionRepository;
        this.workerProfileRepository = workerProfileRepository;
        this.currentUserService = currentUserService;
    }

    @Transactional(readOnly = true)
    public EquityDashboardResponse getDashboard(Long workerId) {
        authorizeWorkerOrAdmin(workerId);

        List<EquityTransaction> transactions = equityTransactionRepository.findByWorkerId(workerId);

        BigDecimal totalEarned = BigDecimal.ZERO;
        BigDecimal totalRedeemed = BigDecimal.ZERO;

        for (EquityTransaction tx : transactions) {
            BigDecimal pts = BigDecimal.valueOf(tx.getPoints());
            if (tx.getTransactionType() == EquityTransactionType.EARNED) {
                totalEarned = totalEarned.add(pts);
            } else if (tx.getTransactionType() == EquityTransactionType.REDEEMED) {
                totalRedeemed = totalRedeemed.add(pts);
            }
        }

        BigDecimal currentEquity = totalEarned.subtract(totalRedeemed);

        List<EquityTransactionResponse> dtos = transactions.stream()
                .map(this::toResponse)
                .toList();

        return new EquityDashboardResponse(workerId, currentEquity, totalEarned, totalRedeemed, dtos);
    }

    @Transactional(readOnly = true)
    public List<EquityTransactionResponse> getTransactions(Long workerId) {
        authorizeWorkerOrAdmin(workerId);

        return equityTransactionRepository.findByWorkerId(workerId).stream()
                .map(this::toResponse)
                .toList();
    }

    private void authorizeWorkerOrAdmin(Long workerId) {
        User currentUser = currentUserService.requireCurrentUser();

        if (currentUser.getRole() == Role.COOP_ADMIN) {
            return;
        }

        WorkerProfile profile = workerProfileRepository.findById(workerId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Worker not found"));

        if (!profile.getUser().getId().equals(currentUser.getId())) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Not authorized to view this equity data");
        }
    }

    private EquityTransactionResponse toResponse(EquityTransaction tx) {
        Long bookingId = tx.getBooking() != null ? tx.getBooking().getId() : null;
        return new EquityTransactionResponse(
                tx.getId(),
                tx.getWorker().getId(),
                bookingId,
                BigDecimal.valueOf(tx.getPoints()),
                tx.getTransactionType(),
                tx.getDescription(),
                tx.getCreatedAt()
        );
    }
}
