package com.fusion.config;

import com.fusion.entity.Booking;
import com.fusion.entity.BookingMessage;
import com.fusion.entity.Dispute;
import com.fusion.entity.EquityTransaction;
import com.fusion.entity.EscrowPayment;
import com.fusion.entity.PlatformPolicy;
import com.fusion.entity.Review;
import com.fusion.entity.ServiceItem;
import com.fusion.entity.User;
import com.fusion.entity.WelfareClaim;
import com.fusion.entity.WorkerCertificate;
import com.fusion.entity.WorkerProfile;
import com.fusion.entity.enums.CertificateStatus;
import com.fusion.entity.enums.BookingStatus;
import com.fusion.entity.enums.DisputeStatus;
import com.fusion.entity.enums.EquityTransactionType;
import com.fusion.entity.enums.EscrowStatus;
import com.fusion.entity.enums.Role;
import com.fusion.entity.enums.SkillCategory;
import com.fusion.entity.enums.WelfareClaimStatus;
import com.fusion.entity.enums.WelfareClaimType;
import com.fusion.entity.enums.WorkerAvailabilityStatus;
import com.fusion.repository.BookingMessageRepository;
import com.fusion.repository.BookingRepository;
import com.fusion.repository.DisputeRepository;
import com.fusion.repository.EquityTransactionRepository;
import com.fusion.repository.EscrowPaymentRepository;
import com.fusion.repository.ReviewRepository;
import com.fusion.repository.ServiceItemRepository;
import com.fusion.repository.PlatformPolicyRepository;
import com.fusion.repository.UserRepository;
import com.fusion.repository.WelfareClaimRepository;
import com.fusion.repository.WorkerCertificateRepository;
import com.fusion.repository.WorkerProfileRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Component
@ConditionalOnProperty(name = "fusion.seed-data.enabled", havingValue = "true", matchIfMissing = true)
public class DataInitializer implements CommandLineRunner {

    private final UserRepository userRepository;
    private final WorkerProfileRepository workerProfileRepository;
    private final BookingRepository bookingRepository;
    private final EscrowPaymentRepository escrowPaymentRepository;
    private final DisputeRepository disputeRepository;
    private final EquityTransactionRepository equityTransactionRepository;
    private final ServiceItemRepository serviceItemRepository;
    private final ReviewRepository reviewRepository;
    private final BookingMessageRepository bookingMessageRepository;
    private final PlatformPolicyRepository platformPolicyRepository;
    private final WelfareClaimRepository welfareClaimRepository;
    private final WorkerCertificateRepository workerCertificateRepository;
    private final PasswordEncoder passwordEncoder;

    public DataInitializer(
            UserRepository userRepository,
            WorkerProfileRepository workerProfileRepository,
            BookingRepository bookingRepository,
            EscrowPaymentRepository escrowPaymentRepository,
            DisputeRepository disputeRepository,
            EquityTransactionRepository equityTransactionRepository,
            ServiceItemRepository serviceItemRepository,
            ReviewRepository reviewRepository,
            BookingMessageRepository bookingMessageRepository,
            PlatformPolicyRepository platformPolicyRepository,
            WelfareClaimRepository welfareClaimRepository,
            WorkerCertificateRepository workerCertificateRepository,
            PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.workerProfileRepository = workerProfileRepository;
        this.bookingRepository = bookingRepository;
        this.escrowPaymentRepository = escrowPaymentRepository;
        this.disputeRepository = disputeRepository;
        this.equityTransactionRepository = equityTransactionRepository;
        this.serviceItemRepository = serviceItemRepository;
        this.reviewRepository = reviewRepository;
        this.bookingMessageRepository = bookingMessageRepository;
        this.platformPolicyRepository = platformPolicyRepository;
        this.welfareClaimRepository = welfareClaimRepository;
        this.workerCertificateRepository = workerCertificateRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    public void run(String... args) {
        if (userRepository.count() == 0) {
            seedUsersAndBookings();
        }
        seedServiceItems();
        seedReview();
        seedBookingMessages();
        seedPlatformPolicy();
        seedWelfareClaim();
        seedCertificates();
    }

    private void seedUsersAndBookings() {

        String adminPassword = passwordEncoder.encode("Admin@123");
        String workerPassword = passwordEncoder.encode("Worker@123");
        String customerPassword = passwordEncoder.encode("Customer@123");

        userRepository.save(user("Coop Admin", "admin@fusion.coop", "9000000001", adminPassword, Role.COOP_ADMIN));

        User krish = userRepository.save(user("Krish", "krish@fusion.coop", "9000000002", workerPassword, Role.WORKER));
        User pavan = userRepository.save(user("Pavan", "pavan@fusion.coop", "9000000003", workerPassword, Role.WORKER));
        User rishi = userRepository.save(user("Rishi", "rishi@fusion.coop", "9000000004", workerPassword, Role.WORKER));

        User customer1 = userRepository.save(user("Customer One", "customer1@fusion.coop", "9000000005", customerPassword, Role.CUSTOMER));
        User customer2 = userRepository.save(user("Customer Two", "customer2@fusion.coop", "9000000006", customerPassword, Role.CUSTOMER));

        WorkerProfile krishProfile = workerProfileRepository.save(profile(
                krish, SkillCategory.ELECTRICIAN, "450.00", WorkerAvailabilityStatus.AVAILABLE, 30, 4.8, 6, "Hyderabad"));
        WorkerProfile pavanProfile = workerProfileRepository.save(profile(
                pavan, SkillCategory.PLUMBER, "400.00", WorkerAvailabilityStatus.ON_JOB, 10, 4.5, 4, "Secunderabad"));
        WorkerProfile rishiProfile = workerProfileRepository.save(profile(
                rishi, SkillCategory.CARPENTER, "380.00", WorkerAvailabilityStatus.AVAILABLE, 0, 4.2, 3, "Gachibowli"));

        LocalDateTime now = LocalDateTime.now();

        Booking completed = bookingRepository.save(Booking.builder()
                .customer(customer1)
                .worker(krishProfile)
                .serviceCategory(SkillCategory.ELECTRICIAN)
                .jobDescription("Replace faulty switchboard and test circuits")
                .status(BookingStatus.COMPLETED)
                .totalAmount(new BigDecimal("1800.00"))
                .scheduledTime(now.minusDays(5))
                .completedAt(now.minusDays(4))
                .build());

        Booking inProgress = bookingRepository.save(Booking.builder()
                .customer(customer2)
                .worker(pavanProfile)
                .serviceCategory(SkillCategory.PLUMBER)
                .jobDescription("Fix leaking kitchen sink and replace washer")
                .status(BookingStatus.IN_PROGRESS)
                .totalAmount(new BigDecimal("1200.00"))
                .scheduledTime(now.minusHours(3))
                .build());

        Booking disputed = bookingRepository.save(Booking.builder()
                .customer(customer1)
                .worker(rishiProfile)
                .serviceCategory(SkillCategory.CARPENTER)
                .jobDescription("Repair wardrobe door that still sticks")
                .status(BookingStatus.DISPUTED)
                .totalAmount(new BigDecimal("900.00"))
                .scheduledTime(now.minusDays(2))
                .build());

        escrowPaymentRepository.save(EscrowPayment.builder()
                .booking(completed)
                .amount(completed.getTotalAmount())
                .status(EscrowStatus.RELEASED_TO_WORKER)
                .releasedAt(now.minusDays(4))
                .build());

        escrowPaymentRepository.save(EscrowPayment.builder()
                .booking(inProgress)
                .amount(inProgress.getTotalAmount())
                .status(EscrowStatus.HELD)
                .build());

        escrowPaymentRepository.save(EscrowPayment.builder()
                .booking(disputed)
                .amount(disputed.getTotalAmount())
                .status(EscrowStatus.HELD)
                .build());

        disputeRepository.save(Dispute.builder()
                .booking(disputed)
                .raisedBy(customer1)
                .reason("Incomplete carpentry work")
                .description("Wardrobe door still does not close after the visit")
                .status(DisputeStatus.OPEN)
                .build());

        equityTransactionRepository.save(EquityTransaction.builder()
                .worker(krishProfile)
                .booking(completed)
                .points(20)
                .transactionType(EquityTransactionType.EARNED)
                .description("Points earned for completed electrical job")
                .build());

        equityTransactionRepository.save(EquityTransaction.builder()
                .worker(krishProfile)
                .booking(completed)
                .points(15)
                .transactionType(EquityTransactionType.EARNED)
                .description("Bonus points for on-time completion")
                .build());

        equityTransactionRepository.save(EquityTransaction.builder()
                .worker(krishProfile)
                .points(5)
                .transactionType(EquityTransactionType.REDEEMED)
                .description("Redeemed points toward coop share")
                .build());
    }

    private void seedServiceItems() {
        if (serviceItemRepository.count() != 0) {
            return;
        }
        serviceItemRepository.save(service("Switchboard repair", SkillCategory.ELECTRICIAN, "Replace a faulty switchboard and test circuits", "800.00", 90, true));
        serviceItemRepository.save(service("Ceiling fan installation", SkillCategory.ELECTRICIAN, "Install and balance a ceiling fan", "650.00", 75, true));
        serviceItemRepository.save(service("Leak repair", SkillCategory.PLUMBER, "Fix a leaking tap or sink washer", "500.00", 60, true));
        serviceItemRepository.save(service("Drain cleaning", SkillCategory.PLUMBER, "Clear a blocked kitchen or bathroom drain", "700.00", 90, true));
        serviceItemRepository.save(service("Door repair", SkillCategory.CARPENTER, "Repair a sticking door or wardrobe hinge", "550.00", 80, true));
        serviceItemRepository.save(service("Shelf fitting", SkillCategory.CARPENTER, "Fit a wall shelf and check the level", "600.00", 70, true));
        serviceItemRepository.save(service("Home cleaning", SkillCategory.CLEANING, "Standard home cleaning for one visit", "900.00", 180, true));
        serviceItemRepository.save(service("Deep kitchen clean", SkillCategory.CLEANING, "Deep clean for kitchen surfaces and appliances", "1200.00", 240, false));
    }

    private void seedReview() {
        if (reviewRepository.count() != 0) {
            return;
        }
        bookingRepository.findById(1L).ifPresent(booking -> reviewRepository.save(Review.builder()
                .booking(booking)
                .worker(booking.getWorker())
                .customer(booking.getCustomer())
                .rating(5)
                .comment("Switchboard replacement was neat and finished on time")
                .build()));
    }

    private void seedBookingMessages() {
        if (bookingMessageRepository.count() != 0) {
            return;
        }
        bookingRepository.findById(1L).ifPresent(booking -> {
            message(booking, booking.getCustomer(), "The switchboard is sparking near the kitchen.");
            message(booking, booking.getWorker().getUser(), "I can replace it this week and test the circuits.");
        });
        bookingRepository.findById(2L).ifPresent(booking ->
                message(booking, booking.getCustomer(), "The kitchen sink is still dripping under the cabinet."));
    }

    private void seedPlatformPolicy() {
        if (platformPolicyRepository.count() != 0) {
            return;
        }
        platformPolicyRepository.save(PlatformPolicy.builder()
                .platformFeePercent(new BigDecimal("10.00"))
                .workerPayoutPercent(new BigDecimal("90.00"))
                .welfarePoolPercent(new BigDecimal("2.00"))
                .escrowAutoReleaseHours(48)
                .disputeWindowDays(7)
                .workerSelfSignupEnabled(true)
                .aiFallbackEnabled(true)
                .build());
    }

    private void seedWelfareClaim() {
        if (welfareClaimRepository.count() != 0) {
            return;
        }
        workerProfileRepository.findAll().stream().findFirst().ifPresent(worker ->
                welfareClaimRepository.save(WelfareClaim.builder()
                        .worker(worker)
                        .claimType(WelfareClaimType.MEDICAL)
                        .amount(new BigDecimal("2500.00"))
                        .description("Clinic visit after a worksite injury")
                        .status(WelfareClaimStatus.PENDING)
                        .build()));
    }

    private void seedCertificates() {
        if (workerCertificateRepository.count() != 0) {
            return;
        }
        var workers = workerProfileRepository.findAll();
        if (workers.isEmpty()) {
            return;
        }
        WorkerProfile verifiedWorker = workers.get(0);
        WorkerProfile pendingWorker = workers.size() > 1 ? workers.get(1) : workers.get(0);
        workerCertificateRepository.save(WorkerCertificate.builder()
                .worker(verifiedWorker)
                .title("Licensed Electrician")
                .issuer("Telangana Electrical Board")
                .referenceCode("EL-2024-0142")
                .fileName("electrician-license.pdf")
                .status(CertificateStatus.VERIFIED)
                .build());
        workerCertificateRepository.save(WorkerCertificate.builder()
                .worker(pendingWorker)
                .title("Plumbing Trade Certificate")
                .issuer("State Skill Council")
                .referenceCode("PL-2025-0088")
                .fileName("plumbing-certificate.pdf")
                .status(CertificateStatus.PENDING)
                .build());
    }

    private ServiceItem service(
            String title,
            SkillCategory skillCategory,
            String description,
            String basePrice,
            int estimatedDurationMinutes,
            boolean active) {
        return ServiceItem.builder()
                .title(title)
                .skillCategory(skillCategory)
                .description(description)
                .basePrice(new BigDecimal(basePrice))
                .estimatedDurationMinutes(estimatedDurationMinutes)
                .active(active)
                .build();
    }

    private void message(Booking booking, User sender, String content) {
        bookingMessageRepository.save(BookingMessage.builder()
                .booking(booking)
                .sender(sender)
                .content(content)
                .build());
    }

    private User user(String fullName, String email, String phone, String password, Role role) {
        return User.builder()
                .fullName(fullName)
                .email(email)
                .phone(phone)
                .password(password)
                .role(role)
                .build();
    }

    private WorkerProfile profile(
            User user,
            SkillCategory skillCategory,
            String hourlyRate,
            WorkerAvailabilityStatus availabilityStatus,
            int equityPoints,
            double rating,
            int experienceYears,
            String serviceArea) {
        return WorkerProfile.builder()
                .user(user)
                .skillCategory(skillCategory)
                .hourlyRate(new BigDecimal(hourlyRate))
                .availabilityStatus(availabilityStatus)
                .equityPoints(equityPoints)
                .rating(rating)
                .experienceYears(experienceYears)
                .serviceArea(serviceArea)
                .build();
    }
}
