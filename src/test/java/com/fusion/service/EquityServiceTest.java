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
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class EquityServiceTest {

    @Mock
    private EquityTransactionRepository equityTransactionRepository;

    @Mock
    private WorkerProfileRepository workerProfileRepository;

    @Mock
    private CurrentUserService currentUserService;

    @InjectMocks
    private EquityService equityService;

    private User workerUser;
    private WorkerProfile worker;

    @BeforeEach
    void setUp() {
        workerUser = new User();
        workerUser.setId(10L);

        worker = new WorkerProfile();
        worker.setId(1L);
        worker.setUser(workerUser);
    }

    @Test
    void getDashboard_Success_ByWorker() {
        when(currentUserService.requireCurrentUser()).thenReturn(workerUser);
        when(workerProfileRepository.findById(1L)).thenReturn(Optional.of(worker));

        EquityTransaction t1 = new EquityTransaction();
        t1.setWorker(worker);
        t1.setPoints(100);
        t1.setTransactionType(EquityTransactionType.EARNED);

        EquityTransaction t2 = new EquityTransaction();
        t2.setWorker(worker);
        t2.setPoints(20);
        t2.setTransactionType(EquityTransactionType.REDEEMED);

        when(equityTransactionRepository.findByWorkerId(1L)).thenReturn(List.of(t1, t2));

        EquityDashboardResponse response = equityService.getDashboard(1L);

        assertThat(response.getWorkerId()).isEqualTo(1L);
        assertThat(response.getTotalEarned()).isEqualByComparingTo(BigDecimal.valueOf(100));
        assertThat(response.getTotalRedeemed()).isEqualByComparingTo(BigDecimal.valueOf(20));
        assertThat(response.getCurrentEquity()).isEqualByComparingTo(BigDecimal.valueOf(80));
    }

    @Test
    void getDashboard_Success_ByAdmin() {
        User admin = new User();
        admin.setId(99L);
        admin.setRole(Role.COOP_ADMIN);

        when(currentUserService.requireCurrentUser()).thenReturn(admin);
        when(equityTransactionRepository.findByWorkerId(1L)).thenReturn(List.of());

        EquityDashboardResponse response = equityService.getDashboard(1L);

        assertThat(response.getCurrentEquity()).isEqualByComparingTo(BigDecimal.ZERO);
    }

    @Test
    void getDashboard_FailsIfNotOwnerOrAdmin() {
        User otherWorker = new User();
        otherWorker.setId(11L);

        when(currentUserService.requireCurrentUser()).thenReturn(otherWorker);
        when(workerProfileRepository.findById(1L)).thenReturn(Optional.of(worker));

        assertThatThrownBy(() -> equityService.getDashboard(1L))
                .isInstanceOf(ResponseStatusException.class)
                .hasMessageContaining("Not authorized");
    }

    @Test
    void getTransactions_Success() {
        when(currentUserService.requireCurrentUser()).thenReturn(workerUser);
        when(workerProfileRepository.findById(1L)).thenReturn(Optional.of(worker));

        EquityTransaction t1 = new EquityTransaction();
        t1.setWorker(worker);
        t1.setPoints(50);
        t1.setTransactionType(EquityTransactionType.EARNED);

        when(equityTransactionRepository.findByWorkerId(1L)).thenReturn(List.of(t1));

        List<EquityTransactionResponse> response = equityService.getTransactions(1L);

        assertThat(response).hasSize(1);
        assertThat(response.get(0).getPoints()).isEqualByComparingTo(BigDecimal.valueOf(50));
    }
}
