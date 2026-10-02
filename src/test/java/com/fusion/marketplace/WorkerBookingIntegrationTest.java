package com.fusion.marketplace;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fusion.entity.User;
import com.fusion.entity.WorkerProfile;
import com.fusion.entity.enums.Role;
import com.fusion.entity.enums.SkillCategory;
import com.fusion.entity.enums.WorkerAvailabilityStatus;
import com.fusion.repository.BookingRepository;
import com.fusion.repository.UserRepository;
import com.fusion.repository.WorkerProfileRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.web.servlet.MockMvc;

import java.math.BigDecimal;
import java.time.LocalDateTime;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
class WorkerBookingIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private WorkerProfileRepository workerProfileRepository;

    @Autowired
    private BookingRepository bookingRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    private final ObjectMapper objectMapper = new ObjectMapper();

    @BeforeEach
    void cleanData() {
        bookingRepository.deleteAll();
        workerProfileRepository.deleteAll();
        userRepository.deleteAll();
    }

    @Test
    void workerAndBookingMarketplaceFlow() throws Exception {
        String customerToken = registerAndLogin(
                "customer@example.com",
                "Customer One",
                "+1-555-1000",
                "secret12");

        WorkerProfile worker = createWorker(
                "worker@example.com",
                "Worker One",
                SkillCategory.PLUMBER,
                new BigDecimal("50.00"));

        String workerToken = login("worker@example.com", "workerpass");

        mockMvc.perform(get("/api/v1/workers"))
                .andExpect(status().isUnauthorized());

        String workersJson = mockMvc.perform(get("/api/v1/workers")
                        .header("Authorization", "Bearer " + customerToken))
                .andExpect(status().isOk())
                .andReturn()
                .getResponse()
                .getContentAsString();

        assertThat(objectMapper.readTree(workersJson)).hasSize(1);

        mockMvc.perform(get("/api/v1/workers/9999")
                        .header("Authorization", "Bearer " + customerToken))
                .andExpect(status().isNotFound());

        mockMvc.perform(put("/api/v1/workers/" + worker.getId() + "/availability")
                        .header("Authorization", "Bearer " + customerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"availabilityStatus\":\"UNAVAILABLE\"}"))
                .andExpect(status().isForbidden());

        mockMvc.perform(put("/api/v1/workers/" + worker.getId() + "/availability")
                        .header("Authorization", "Bearer " + workerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"availabilityStatus\":\"UNAVAILABLE\"}"))
                .andExpect(status().isOk());

        String createBookingUnavailableBody = """
                {
                  "workerId": %d,
                  "serviceCategory": "PLUMBER",
                  "jobDescription": "Fix kitchen sink",
                  "scheduledTime": "%s",
                  "estimatedHours": 2
                }
                """.formatted(worker.getId(), LocalDateTime.now().plusDays(2));

        mockMvc.perform(post("/api/v1/bookings")
                        .header("Authorization", "Bearer " + customerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(createBookingUnavailableBody))
                .andExpect(status().isBadRequest());

        mockMvc.perform(put("/api/v1/workers/" + worker.getId() + "/availability")
                        .header("Authorization", "Bearer " + workerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"availabilityStatus\":\"AVAILABLE\"}"))
                .andExpect(status().isOk());

        LocalDateTime scheduledTime = LocalDateTime.now().plusDays(2);
        String createBookingBody = """
                {
                  "workerId": %d,
                  "serviceCategory": "PLUMBER",
                  "jobDescription": "Fix kitchen sink",
                  "scheduledTime": "%s",
                  "estimatedHours": 2
                }
                """.formatted(worker.getId(), scheduledTime);

        String bookingResponse = mockMvc.perform(post("/api/v1/bookings")
                        .header("Authorization", "Bearer " + customerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(createBookingBody))
                .andExpect(status().isCreated())
                .andReturn()
                .getResponse()
                .getContentAsString();

        JsonNode booking = objectMapper.readTree(bookingResponse);
        assertThat(booking.get("status").asText()).isEqualTo("PENDING");
        assertThat(booking.get("totalAmount").decimalValue()).isEqualByComparingTo("100.00");
        long bookingId = booking.get("id").asLong();

        mockMvc.perform(get("/api/v1/bookings/" + bookingId)
                        .header("Authorization", "Bearer " + customerToken))
                .andExpect(status().isOk());

        String otherCustomerToken = registerAndLogin(
                "other@example.com",
                "Other Customer",
                "+1-555-2000",
                "secret12");

        mockMvc.perform(get("/api/v1/bookings/" + bookingId)
                        .header("Authorization", "Bearer " + otherCustomerToken))
                .andExpect(status().isForbidden());

        mockMvc.perform(put("/api/v1/bookings/" + bookingId + "/status")
                        .header("Authorization", "Bearer " + workerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"ACCEPTED\"}"))
                .andExpect(status().isOk());

        mockMvc.perform(put("/api/v1/bookings/" + bookingId + "/status")
                        .header("Authorization", "Bearer " + customerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"COMPLETED\"}"))
                .andExpect(status().isForbidden());

        mockMvc.perform(put("/api/v1/bookings/" + bookingId + "/status")
                        .header("Authorization", "Bearer " + workerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"COMPLETED\"}"))
                .andExpect(status().isBadRequest());
    }

    private WorkerProfile createWorker(
            String email,
            String fullName,
            SkillCategory skill,
            BigDecimal hourlyRate) {
        User workerUser = User.builder()
                .fullName(fullName)
                .email(email)
                .phone("+1-555-9999")
                .password(passwordEncoder.encode("workerpass"))
                .role(Role.WORKER)
                .build();
        workerUser = userRepository.save(workerUser);

        WorkerProfile profile = WorkerProfile.builder()
                .user(workerUser)
                .skillCategory(skill)
                .hourlyRate(hourlyRate)
                .availabilityStatus(WorkerAvailabilityStatus.AVAILABLE)
                .experienceYears(5)
                .serviceArea("Downtown")
                .build();
        return workerProfileRepository.save(profile);
    }

    private String registerAndLogin(String email, String fullName, String phone, String password)
            throws Exception {
        mockMvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {
                                  "fullName":"%s",
                                  "email":"%s",
                                  "phone":"%s",
                                  "password":"%s"
                                }
                                """.formatted(fullName, email, phone, password)))
                .andExpect(status().isCreated());
        return login(email, password);
    }

    private String login(String email, String password) throws Exception {
        String response = mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("""
                                {"email":"%s","password":"%s"}
                                """.formatted(email, password)))
                .andExpect(status().isOk())
                .andReturn()
                .getResponse()
                .getContentAsString();
        return objectMapper.readTree(response).get("token").asText();
    }
}
