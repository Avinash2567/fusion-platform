package com.fusion.service;

import com.fusion.dto.ai.AiChatRequest;
import com.fusion.dto.ai.AiChatResponse;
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
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;
import java.util.Optional;

@Service
public class AiService {

    private final ChatModel chatModel;
    private final WorkerProfileRepository workerProfileRepository;
    private final DisputeRepository disputeRepository;
    private final CurrentUserService currentUserService;
    private final String geminiApiKey;

    public AiService(ChatModel chatModel,
                     WorkerProfileRepository workerProfileRepository,
                     DisputeRepository disputeRepository,
                     CurrentUserService currentUserService,
                     @Value("${fusion.ai.gemini.api-key:}") String geminiApiKey) {
        this.chatModel = chatModel;
        this.workerProfileRepository = workerProfileRepository;
        this.disputeRepository = disputeRepository;
        this.currentUserService = currentUserService;
        this.geminiApiKey = geminiApiKey;
    }

    public AiChatResponse chat(AiChatRequest request) {
        String prompt = "You are Fusion AI, a concise coop copilot for bookings, workers, prices, and disputes. "
                + "Answer in plain text.\nMessage: " + request.getMessage();
        if (request.getContext() != null && !request.getContext().isBlank()) {
            prompt = prompt + "\nContext: " + request.getContext();
        }
        Optional<String> reply;
        try {
            reply = tryGemini(prompt);
        } catch (RuntimeException ex) {
            reply = Optional.empty();
        }
        if (reply.isPresent()) {
            return new AiChatResponse(reply.get(), false);
        }
        return new AiChatResponse(offlineChatReply(request), true);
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

        Optional<String> generated;
        try {
            generated = tryGemini(prompt.toString());
        } catch (RuntimeException ex) {
            return new SmartMatchResponse(List.of(), "AI matching is temporarily unavailable.");
        }
        if (generated.isEmpty()) {
            return fallbackSmartMatch(request, availableWorkers);
        }
        String aiOutput = generated.get();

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

        Optional<String> generated;
        try {
            generated = tryGemini(prompt.toString());
        } catch (RuntimeException ex) {
            return new FairPriceResponse(
                    BigDecimal.ZERO,
                    BigDecimal.ZERO,
                    "AI pricing is temporarily unavailable.",
                    List.of());
        }
        if (generated.isEmpty()) {
            return fallbackFairPrice(request);
        }
        String aiOutput = generated.get();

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

        Optional<String> generated;
        try {
            generated = tryGemini(prompt.toString());
        } catch (RuntimeException ex) {
            return new DisputeSummaryResponse(
                    null, null, null, null, null, null,
                    "AI dispute summarization is temporarily unavailable.");
        }
        if (generated.isEmpty()) {
            return fallbackDisputeSummary(activeDispute, booking);
        }
        String aiOutput = generated.get();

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

    private Optional<String> tryGemini(String prompt) {
        if (geminiApiKey == null || geminiApiKey.isBlank()) {
            return Optional.empty();
        }
        String output = chatModel.chat(prompt);
        if (output == null || output.isBlank()) {
            return Optional.empty();
        }
        return Optional.of(output.trim());
    }

    private SmartMatchResponse fallbackSmartMatch(SmartMatchRequest request, List<WorkerProfile> availableWorkers) {
        String requirement = lower(request.getRequirement());
        String location = lower(request.getLocation());
        List<SmartMatchResponse.MatchedWorker> matches = availableWorkers.stream()
                .sorted(Comparator
                        .comparingInt((WorkerProfile worker) -> matchScore(worker, requirement, location))
                        .reversed()
                        .thenComparing(WorkerProfile::getRating, Comparator.nullsLast(Comparator.reverseOrder())))
                .limit(3)
                .map(worker -> new SmartMatchResponse.MatchedWorker(
                        worker.getId(),
                        worker.getUser().getFullName(),
                        worker.getSkillCategory().name(),
                        worker.getRating(),
                        "Ranked from saved profiles by skill, service area, and rating"))
                .toList();
        return new SmartMatchResponse(matches, "Offline match using available worker profiles.");
    }

    private int matchScore(WorkerProfile worker, String requirement, String location) {
        int score = 0;
        String skill = worker.getSkillCategory().name().toLowerCase(Locale.ROOT).replace('_', ' ');
        if (!requirement.isEmpty() && (requirement.contains(skill) || skill.contains(requirement))) {
            score += 5;
        }
        String area = lower(worker.getServiceArea());
        if (!location.isEmpty() && !area.isEmpty() && (area.contains(location) || location.contains(area))) {
            score += 3;
        }
        if (worker.getRating() != null) {
            score += (int) Math.round(worker.getRating());
        }
        return score;
    }

    private FairPriceResponse fallbackFairPrice(FairPriceRequest request) {
        String category = request.getServiceCategory() == null ? "" : request.getServiceCategory().trim();
        List<WorkerProfile> matches = workerProfileRepository.findAll().stream()
                .filter(worker -> matchesCategory(worker.getSkillCategory(), category))
                .toList();
        BigDecimal rate;
        String basis;
        if (matches.isEmpty()) {
            rate = defaultHourlyRate(category);
            basis = "category default";
        } else {
            BigDecimal sum = matches.stream()
                    .map(WorkerProfile::getHourlyRate)
                    .reduce(BigDecimal.ZERO, BigDecimal::add);
            rate = sum.divide(BigDecimal.valueOf(matches.size()), 2, RoundingMode.HALF_UP);
            basis = "average stored worker rate";
        }
        BigDecimal hours = request.getEstimatedHours() == null ? BigDecimal.ONE : request.getEstimatedHours();
        return new FairPriceResponse(
                rate,
                rate.multiply(hours).setScale(2, RoundingMode.HALF_UP),
                "Rule-based estimate from " + basis + " because Gemini is unavailable.",
                List.of("Uses local worker rates when the category matches", "Otherwise uses a fixed category rate"));
    }

    private boolean matchesCategory(SkillCategory skillCategory, String requested) {
        if (requested.isEmpty()) {
            return false;
        }
        String normalized = requested.toUpperCase(Locale.ROOT).replace(' ', '_').replace('-', '_');
        return skillCategory.name().equals(normalized) || skillCategory.name().equalsIgnoreCase(requested);
    }

    private BigDecimal defaultHourlyRate(String category) {
        String normalized = category.toUpperCase(Locale.ROOT).replace(' ', '_').replace('-', '_');
        return switch (normalized) {
            case "ELECTRICIAN" -> new BigDecimal("450.00");
            case "PLUMBER" -> new BigDecimal("400.00");
            case "CARPENTER" -> new BigDecimal("380.00");
            case "CLEANING" -> new BigDecimal("300.00");
            default -> new BigDecimal("350.00");
        };
    }

    private DisputeSummaryResponse fallbackDisputeSummary(Dispute dispute, Booking booking) {
        User reporter = dispute.getRaisedBy();
        boolean raisedByCustomer = reporter != null
                && reporter.getId() != null
                && reporter.getId().equals(booking.getCustomer().getId());
        String reporterLabel = reporter == null || reporter.getFullName() == null
                ? "Unknown reporter"
                : reporter.getFullName();
        String statement = dispute.getDescription() == null ? "" : dispute.getDescription();
        String customerSide = raisedByCustomer
                ? statement
                : "No separate customer statement is stored.";
        String workerSide = raisedByCustomer
                ? "No separate worker statement is stored."
                : statement;
        String unresolved = dispute.getStatus().name().equals("OPEN")
                ? "Dispute is still open."
                : (dispute.getResolution() == null ? "Dispute is closed." : dispute.getResolution());
        String bookingDetails = booking.getJobDescription()
                + " Status: " + booking.getStatus()
                + ". Amount: " + booking.getTotalAmount() + ".";
        return new DisputeSummaryResponse(
                dispute.getReason(),
                bookingDetails,
                customerSide,
                workerSide,
                unresolved,
                "Review booking " + booking.getId()
                        + ", customer " + booking.getCustomer().getFullName()
                        + ", worker " + booking.getWorker().getUser().getFullName()
                        + (reporter == null ? "; reporter " + reporterLabel : "") + ".",
                "Offline summary built from the stored dispute and booking.");
    }

    private String offlineChatReply(AiChatRequest request) {
        String message = lower(request.getMessage());
        long available = workerProfileRepository.findByAvailabilityStatus(WorkerAvailabilityStatus.AVAILABLE).size();
        StringBuilder reply = new StringBuilder("Fusion copilot is offline, so this answer uses saved coop data. ");
        if (message.contains("price") || message.contains("rate") || message.contains("cost")) {
            reply.append("Typical hourly rates are electrician 450, plumber 400, carpenter 380, and cleaning 300. ");
        } else if (message.contains("dispute")) {
            reply.append("Disputes stay on the booking until a coop admin records a resolution. ");
        } else if (message.contains("book") || message.contains("worker")) {
            reply.append(available).append(" workers are currently available. ");
        } else {
            reply.append(available).append(" workers are currently available for bookings, pricing, and disputes. ");
        }
        if (request.getContext() != null && !request.getContext().isBlank()) {
            reply.append("Context received: ").append(request.getContext().trim()).append('.');
        }
        return reply.toString();
    }

    private String lower(String value) {
        return value == null ? "" : value.toLowerCase(Locale.ROOT);
    }
}
