package com.fusion.service;

import com.fusion.entity.User;
import com.fusion.entity.WorkerProfile;
import com.fusion.entity.enums.Role;
import com.fusion.repository.WorkerCertificateRepository;
import com.fusion.repository.WorkerProfileRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class WorkerCertificateServiceTest {

    @Mock
    private WorkerCertificateRepository certificateRepository;

    @Mock
    private WorkerProfileRepository workerProfileRepository;

    @Mock
    private CurrentUserService currentUserService;

    private WorkerCertificateService service;

    @BeforeEach
    void setUp() {
        service = new WorkerCertificateService(certificateRepository, workerProfileRepository, currentUserService);
    }

    @Test
    void listForWorker_AllowsOwningWorker() {
        User owner = user(11L, Role.WORKER);
        WorkerProfile profile = profile(21L, owner);
        when(currentUserService.requireCurrentUser()).thenReturn(owner);
        when(workerProfileRepository.findByUserId(owner.getId())).thenReturn(Optional.of(profile));
        when(certificateRepository.findByWorkerId(profile.getId())).thenReturn(List.of());

        assertThat(service.listForWorker(profile.getId())).isEmpty();
        verify(certificateRepository).findByWorkerId(profile.getId());
    }

    @Test
    void listForWorker_AllowsAdminToViewRequestedWorker() {
        User admin = user(1L, Role.COOP_ADMIN);
        WorkerProfile profile = profile(21L, user(11L, Role.WORKER));
        when(currentUserService.requireCurrentUser()).thenReturn(admin);
        when(workerProfileRepository.findById(profile.getId())).thenReturn(Optional.of(profile));
        when(certificateRepository.findByWorkerId(profile.getId())).thenReturn(List.of());

        assertThat(service.listForWorker(profile.getId())).isEmpty();
        verify(certificateRepository).findByWorkerId(profile.getId());
    }

    @Test
    void listForWorker_RejectsCustomer() {
        when(currentUserService.requireCurrentUser()).thenReturn(user(31L, Role.CUSTOMER));

        assertForbidden(() -> service.listForWorker(21L));
        verifyNoInteractions(workerProfileRepository, certificateRepository);
    }

    @Test
    void listForWorker_RejectsAnotherWorkersProfile() {
        User owner = user(11L, Role.WORKER);
        WorkerProfile ownProfile = profile(21L, owner);
        when(currentUserService.requireCurrentUser()).thenReturn(owner);
        when(workerProfileRepository.findByUserId(owner.getId())).thenReturn(Optional.of(ownProfile));

        assertForbidden(() -> service.listForWorker(22L));
        verifyNoInteractions(certificateRepository);
    }

    private static void assertForbidden(Runnable action) {
        assertThatThrownBy(() -> action.run())
                .isInstanceOfSatisfying(ResponseStatusException.class, exception ->
                        assertThat(exception.getStatusCode()).isEqualTo(HttpStatus.FORBIDDEN));
    }

    private static User user(Long id, Role role) {
        User user = new User();
        user.setId(id);
        user.setRole(role);
        return user;
    }

    private static WorkerProfile profile(Long id, User user) {
        WorkerProfile profile = new WorkerProfile();
        profile.setId(id);
        profile.setUser(user);
        return profile;
    }
}
