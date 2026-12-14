package com.fusion.service;

import com.fusion.dto.ai.DisputeSummaryResponse;
import com.fusion.dto.ai.FairPriceRequest;
import com.fusion.dto.ai.FairPriceResponse;
import com.fusion.dto.ai.SmartMatchRequest;
import com.fusion.dto.ai.SmartMatchResponse;
import com.fusion.entity.Booking;
import com.fusion.entity.Dispute;
import com.fusion.entity.User;
import com.fusion.entity.WorkerProfile;
import com.fusion.entity.enums.SkillCategory;
import com.fusion.entity.enums.WorkerAvailabilityStatus;
import com.fusion.repository.DisputeRepository;
import com.fusion.repository.WorkerProfileRepository;
import dev.langchain4j.model.chat.ChatModel;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class AiServiceTest {

    @Mock
    private ChatModel chatModel;

    @Mock
    private WorkerProfileRepository workerProfileRepository;

    @Mock
    private DisputeRepository disputeRepository;

    @Mock
    private CurrentUserService currentUserService;

    private AiService aiService;

    private WorkerProfile worker;

    @BeforeEach
    void setUp() {
        aiService = new AiService(
                chatModel,
                workerProfileRepository,
                disputeRepository,
                currentUserService,
                "test-api-key");

        User u = new User();
        u.setId(1L);
        u.setFullName("Worker 1");

        worker = new WorkerProfile();
        worker.setId(10L);
        worker.setUser(u);
        worker.setSkillCategory(SkillCategory.PLUMBER);
        worker.setAvailabilityStatus(WorkerAvailabilityStatus.AVAILABLE);
        worker.setHourlyRate(BigDecimal.valueOf(50));
        worker.setRating(4.5);
        worker.setExperienceYears(5);
        worker.setServiceArea("Downtown");
    }

    @Test
    void getSmartMatch_Success() {
        SmartMatchRequest request = new SmartMatchRequest("Fix sink", "Downtown", "Urgent");

        when(workerProfileRepository.findByAvailabilityStatus(WorkerAvailabilityStatus.AVAILABLE))
                .thenReturn(List.of(worker));

        String aiMockOutput = "Reasoning: Matches criteria.\nMATCHED_IDS: 10";
        when(chatModel.chat(anyString())).thenReturn(aiMockOutput);

        SmartMatchResponse response = aiService.getSmartMatch(request);

        assertThat(response.getMatches()).hasSize(1);
        assertThat(response.getMatches().get(0).getWorkerId()).isEqualTo(10L);
        assertThat(response.getAiReasoning()).isEqualTo(aiMockOutput);
    }

    @Test
    void getSmartMatch_NoAvailableWorkers() {
        SmartMatchRequest request = new SmartMatchRequest("Fix sink", "Downtown", "Urgent");

        when(workerProfileRepository.findByAvailabilityStatus(WorkerAvailabilityStatus.AVAILABLE))
                .thenReturn(List.of());

        SmartMatchResponse response = aiService.getSmartMatch(request);

        assertThat(response.getMatches()).isEmpty();
        assertThat(response.getAiReasoning()).contains("No available workers");
        verify(chatModel, never()).chat(anyString());
    }

    @Test
    void getSmartMatch_AiExceptionSafeHandling() {
        SmartMatchRequest request = new SmartMatchRequest("Fix sink", "Downtown", "Urgent");

        when(workerProfileRepository.findByAvailabilityStatus(WorkerAvailabilityStatus.AVAILABLE))
                .thenReturn(List.of(worker));

        when(chatModel.chat(anyString())).thenThrow(new RuntimeException("API error"));

        SmartMatchResponse response = aiService.getSmartMatch(request);

        assertThat(response.getMatches()).isEmpty();
        assertThat(response.getAiReasoning()).contains("temporarily unavailable");
    }

    @Test
    void getFairPrice_Success() {
        FairPriceRequest request = new FairPriceRequest("Plumbing", BigDecimal.valueOf(2.5), "Downtown");

        String aiMockOutput = "RATE: 50.00\nREASON: Standard rate\nASSUMPTIONS: Standard complexity";
        when(chatModel.chat(anyString())).thenReturn(aiMockOutput);

        FairPriceResponse response = aiService.getFairPrice(request);

        assertThat(response.getSuggestedHourlyRate()).isEqualByComparingTo(BigDecimal.valueOf(50));
        assertThat(response.getEstimatedTotal()).isEqualByComparingTo(BigDecimal.valueOf(125));
        assertThat(response.getReasoning()).isEqualTo("Standard rate");
        assertThat(response.getAssumptions()).containsExactly("Standard complexity");
    }

    @Test
    void getFairPrice_AiExceptionSafeHandling() {
        FairPriceRequest request = new FairPriceRequest("Plumbing", BigDecimal.valueOf(2.5), "Downtown");

        when(chatModel.chat(anyString())).thenThrow(new RuntimeException("API error"));

        FairPriceResponse response = aiService.getFairPrice(request);

        assertThat(response.getSuggestedHourlyRate()).isEqualByComparingTo(BigDecimal.ZERO);
        assertThat(response.getEstimatedTotal()).isEqualByComparingTo(BigDecimal.ZERO);
        assertThat(response.getReasoning()).contains("temporarily unavailable");
        assertThat(response.getAssumptions()).isEmpty();
    }

    @Test
    void getDisputeSummary_Success() {
        Dispute dispute = new Dispute();
        dispute.setId(50L);
        dispute.setReason("Late");
        dispute.setDescription("Worker was 2 hours late");

        Booking booking = new Booking();
        booking.setId(100L);
        booking.setJobDescription("Plumbing");
        booking.setCustomer(worker.getUser()); // reusing worker.getUser() as authorized customer
        booking.setWorker(worker);
        dispute.setBooking(booking);

        when(currentUserService.requireCurrentUser()).thenReturn(worker.getUser());
        when(disputeRepository.findByBookingId(100L)).thenReturn(List.of(dispute));

        String aiMockOutput = "ISSUE: Late\nBOOKING_DETAILS: Plumbing\nCUSTOMER_SIDE: n/a\nWORKER_SIDE: n/a\nUNRESOLVED: time\nSUGGESTED_FACTS: check logs";
        when(chatModel.chat(anyString())).thenReturn(aiMockOutput);

        DisputeSummaryResponse response = aiService.getDisputeSummary(100L);

        assertThat(response.getIssue()).isEqualTo("Late");
        assertThat(response.getBookingDetails()).isEqualTo("Plumbing");
        assertThat(response.getUnresolvedPoints()).isEqualTo("time");
        assertThat(response.getSuggestedFactsForReview()).isEqualTo("check logs");
        assertThat(response.getRawSummary()).isEqualTo(aiMockOutput);
    }

    @Test
    void getDisputeSummary_FailsIfNotAuthorized() {
        Dispute dispute = new Dispute();
        Booking booking = new Booking();
        User otherCustomer = new User();
        otherCustomer.setId(999L);
        User otherWorkerUser = new User();
        otherWorkerUser.setId(888L);
        WorkerProfile otherWorker = new WorkerProfile();
        otherWorker.setUser(otherWorkerUser);

        booking.setCustomer(otherCustomer);
        booking.setWorker(otherWorker);
        dispute.setBooking(booking);

        when(currentUserService.requireCurrentUser()).thenReturn(worker.getUser());
        when(disputeRepository.findByBookingId(100L)).thenReturn(List.of(dispute));

        assertThatThrownBy(() -> aiService.getDisputeSummary(100L))
                .isInstanceOf(org.springframework.web.server.ResponseStatusException.class)
                .hasMessageContaining("Not authorized");
    }

    @Test
    void getDisputeSummary_NoDisputesFound() {
        when(currentUserService.requireCurrentUser()).thenReturn(worker.getUser());
        when(disputeRepository.findByBookingId(100L)).thenReturn(List.of());

        assertThatThrownBy(() -> aiService.getDisputeSummary(100L))
                .isInstanceOf(org.springframework.web.server.ResponseStatusException.class)
                .hasMessageContaining("No disputes found");
    }

    @Test
    void getDisputeSummary_AiExceptionSafeHandling() {
        Dispute dispute = new Dispute();
        Booking booking = new Booking();
        booking.setCustomer(worker.getUser());
        booking.setWorker(worker);
        dispute.setBooking(booking);

        when(currentUserService.requireCurrentUser()).thenReturn(worker.getUser());
        when(disputeRepository.findByBookingId(100L)).thenReturn(List.of(dispute));
        when(chatModel.chat(anyString())).thenThrow(new RuntimeException("API Error"));

        DisputeSummaryResponse response = aiService.getDisputeSummary(100L);

        assertThat(response.getRawSummary()).contains("temporarily unavailable");
        assertThat(response.getIssue()).isNull();
    }

    @Test
    void getDisputeSummary_WithoutGeminiAndReporter_UsesSafeFallback() {
        Booking booking = new Booking();
        booking.setId(100L);
        booking.setJobDescription("Plumbing");
        booking.setCustomer(worker.getUser());
        booking.setWorker(worker);

        Dispute dispute = new Dispute();
        dispute.setBooking(booking);
        dispute.setReason("Leak remains");
        dispute.setDescription("The sink still leaks");
        dispute.setStatus(com.fusion.entity.enums.DisputeStatus.OPEN);

        when(currentUserService.requireCurrentUser()).thenReturn(worker.getUser());
        when(disputeRepository.findByBookingId(100L)).thenReturn(List.of(dispute));

        AiService serviceWithoutKey = new AiService(
                chatModel,
                workerProfileRepository,
                disputeRepository,
                currentUserService,
                "");
        DisputeSummaryResponse response = serviceWithoutKey.getDisputeSummary(100L);

        assertThat(response.getSuggestedFactsForReview()).contains("Unknown reporter");
        assertThat(response.getRawSummary()).contains("Offline summary");
        verify(chatModel, never()).chat(anyString());
    }
}
