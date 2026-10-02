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
import com.fusion.entity.enums.WorkerAvailabilityStatus;
import com.fusion.repository.DisputeRepository;
import com.fusion.repository.WorkerProfileRepository;
import com.fusion.service.CurrentUserService;
import dev.langchain4j.model.chat.ChatModel;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

@Service
public class AiService {

    private final ChatModel chatModel;
    private final WorkerProfileRepository workerProfileRepository;
    private final DisputeRepository disputeRepository;
    private final CurrentUserService currentUserService;

    public AiService(ChatModel chatModel,
                     WorkerProfileRepository workerProfileRepository,
                     DisputeRepository disputeRepository,
                     CurrentUserService currentUserService) {
        this.chatModel = chatModel;
        this.workerProfileRepository = workerProfileRepository;
        this.disputeRepository = disputeRepository;
        this.currentUserService = currentUserService;
    }

    public SmartMatchResponse getSmartMatch(SmartMatchRequest request) {
        List<WorkerProfile> availableWorkers = workerProfileRepository.findByAvailabilityStatus(WorkerAvailabilityStatus.AVAILABLE);

        if (availableWorkers.isEmpty()) {
            return new SmartMatchResponse(List.of(), "No available workers at the moment.");
        }

        StringBuilder prompt = new StringBuilder();
        prompt.append("You are an AI assistant matching a customer requirement to the best available workers.\n");
        prompt.append("Requirement: ").append(request.getRequirement()).append("\n");
        prompt.append("Location: ").append(request.getLocation()).append("\n");
        if (request.getContext() != null) {
            prompt.append("Context: ").append(request.getContext()).append("\n");
        }
        prompt.append("\nAvailable Workers:\n");
        for (WorkerProfile w : availableWorkers) {
            prompt.append("- ID: ").append(w.getId())
                  .append(", Name: ").append(w.getUser().getFullName())
                  .append(", Skill: ").append(w.getSkillCategory().name())
                  .append(", Rating: ").append(w.getRating())
                  .append(", Rate: $").append(w.getHourlyRate())
                  .append(", Area: ").append(w.getServiceArea())
                  .append(", Experience: ").append(w.getExperienceYears()).append(" yrs\n");
        }

        prompt.append("\nPick the top 3 best matching workers based on skill, location, rating, and rate. Return your reasoning first, followed by a list of matched IDs separated by commas on a new line prefixed exactly with 'MATCHED_IDS:'.\n");

        String aiOutput;
        try {
            aiOutput = chatModel.chat(prompt.toString());
        } catch (Exception e) {
            return new SmartMatchResponse(List.of(), "AI matching is temporarily unavailable.");
        }

        if (aiOutput == null || aiOutput.trim().isEmpty()) {
            return new SmartMatchResponse(List.of(), "AI returned an empty response.");
        }

        List<SmartMatchResponse.MatchedWorker> matchedWorkers = new ArrayList<>();
        String[] lines = aiOutput.split("\n");

        for (String line : lines) {
            if (line.trim().startsWith("MATCHED_IDS:")) {
                String idsPart = line.replace("MATCHED_IDS:", "").trim();
                String[] ids = idsPart.split(",");
                for (String idStr : ids) {
                    try {
                        Long wid = Long.parseLong(idStr.trim());
                        availableWorkers.stream()
                                .filter(w -> w.getId().equals(wid))
                                .findFirst()
                                .ifPresent(w -> matchedWorkers.add(
                                        new SmartMatchResponse.MatchedWorker(
                                                w.getId(),
                                                w.getUser().getFullName(),
                                                w.getSkillCategory().name(),
                                                w.getRating(),
                                                "Matched based on AI recommendation")
                                ));
                    } catch (NumberFormatException ignored) {}
                }
            }
        }

        return new SmartMatchResponse(matchedWorkers, aiOutput);
    }

    public FairPriceResponse getFairPrice(FairPriceRequest request) {
        StringBuilder prompt = new StringBuilder();
        prompt.append("You are an AI assistant providing fair price recommendations for gig services.\n");
        prompt.append("Service Category: ").append(request.getServiceCategory()).append("\n");
        prompt.append("Estimated Hours: ").append(request.getEstimatedHours()).append("\n");
        prompt.append("Location/Context: ").append(request.getLocation()).append("\n");

        prompt.append("\nBased on standard market rates, return your response strictly in the following format:\n");
        prompt.append("RATE: <numeric hourly rate>\n");
        prompt.append("REASON: <short reasoning>\n");
        prompt.append("ASSUMPTIONS: <comma separated assumptions>\n");

        String aiOutput;
        try {
            aiOutput = chatModel.chat(prompt.toString());
        } catch (Exception e) {
            return new FairPriceResponse(BigDecimal.ZERO, BigDecimal.ZERO, "AI pricing is temporarily unavailable.", List.of());
        }

        if (aiOutput == null || aiOutput.trim().isEmpty()) {
            return new FairPriceResponse(BigDecimal.ZERO, BigDecimal.ZERO, "AI returned an empty response.", List.of());
        }

        BigDecimal rate = BigDecimal.ZERO;
        String reason = "";
        List<String> assumptions = new ArrayList<>();

        String[] lines = aiOutput.split("\n");
        for (String line : lines) {
            String trimmed = line.trim();
            if (trimmed.startsWith("RATE:")) {
                try {
                    rate = new BigDecimal(trimmed.replace("RATE:", "").trim());
                } catch (NumberFormatException ignored) {}
            } else if (trimmed.startsWith("REASON:")) {
                reason = trimmed.replace("REASON:", "").trim();
            } else if (trimmed.startsWith("ASSUMPTIONS:")) {
                String assmps = trimmed.replace("ASSUMPTIONS:", "").trim();
                for (String a : assmps.split(",")) {
                    assumptions.add(a.trim());
                }
            }
        }

        if (rate.compareTo(BigDecimal.ZERO) == 0 && reason.isEmpty()) {
            reason = "Failed to parse AI output: " + aiOutput;
        }

        BigDecimal total = rate.multiply(request.getEstimatedHours());

        return new FairPriceResponse(rate, total, reason, assumptions);
    }

    public DisputeSummaryResponse getDisputeSummary(Long bookingId) {
        User currentUser = currentUserService.requireCurrentUser();
        List<Dispute> disputes = disputeRepository.findByBookingId(bookingId);

        if (disputes == null || disputes.isEmpty()) {
            throw new ResponseStatusException(org.springframework.http.HttpStatus.NOT_FOUND, "No disputes found for this booking.");
        }

        Dispute activeDispute = disputes.stream().findFirst().orElse(disputes.get(0));
        Booking booking = activeDispute.getBooking();

        boolean isCustomer = booking.getCustomer().getId().equals(currentUser.getId());
        boolean isWorker = booking.getWorker().getUser().getId().equals(currentUser.getId());
        boolean isAdmin = currentUser.getRole() == com.fusion.entity.enums.Role.COOP_ADMIN;

        if (!isCustomer && !isWorker && !isAdmin) {
            throw new ResponseStatusException(org.springframework.http.HttpStatus.FORBIDDEN, "Not authorized to view this dispute summary");
        }

        StringBuilder prompt = new StringBuilder();
        prompt.append("You are a neutral AI assistant summarizing a dispute for an admin review.\n");
        prompt.append("Booking Desc: ").append(booking.getJobDescription()).append("\n");
        prompt.append("Dispute Reason: ").append(activeDispute.getReason()).append("\n");
        prompt.append("Dispute Details: ").append(activeDispute.getDescription()).append("\n");

        prompt.append("\nReturn your summary strictly in this format:\n");
        prompt.append("ISSUE: <complaint>\n");
        prompt.append("BOOKING_DETAILS: <details>\n");
        prompt.append("CUSTOMER_SIDE: <customer side>\n");
        prompt.append("WORKER_SIDE: <worker side>\n");
        prompt.append("UNRESOLVED: <unresolved points>\n");
        prompt.append("SUGGESTED_FACTS: <facts for review>\n");

        String aiOutput;
        try {
            aiOutput = chatModel.chat(prompt.toString());
        } catch (Exception e) {
            return new DisputeSummaryResponse(null, null, null, null, null, null, "AI summary is temporarily unavailable.");
        }

        if (aiOutput == null || aiOutput.trim().isEmpty()) {
            return new DisputeSummaryResponse(null, null, null, null, null, null, "AI returned an empty response.");
        }

        DisputeSummaryResponse response = new DisputeSummaryResponse();
        response.setRawSummary(aiOutput);

        String[] lines = aiOutput.split("\n");
        for (String line : lines) {
            String trimmed = line.trim();
            if (trimmed.startsWith("ISSUE:")) response.setIssue(trimmed.replace("ISSUE:", "").trim());
            else if (trimmed.startsWith("BOOKING_DETAILS:")) response.setBookingDetails(trimmed.replace("BOOKING_DETAILS:", "").trim());
            else if (trimmed.startsWith("CUSTOMER_SIDE:")) response.setCustomerSide(trimmed.replace("CUSTOMER_SIDE:", "").trim());
            else if (trimmed.startsWith("WORKER_SIDE:")) response.setWorkerSide(trimmed.replace("WORKER_SIDE:", "").trim());
            else if (trimmed.startsWith("UNRESOLVED:")) response.setUnresolvedPoints(trimmed.replace("UNRESOLVED:", "").trim());
            else if (trimmed.startsWith("SUGGESTED_FACTS:")) response.setSuggestedFactsForReview(trimmed.replace("SUGGESTED_FACTS:", "").trim());
        }

        return response;
    }
}
