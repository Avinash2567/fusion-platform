package com.fusion.service;

import com.fusion.dto.auth.AuthResponse;
import com.fusion.dto.auth.LoginRequest;
import com.fusion.dto.auth.RegisterRequest;
import com.fusion.dto.auth.UpdateProfileRequest;
import com.fusion.entity.User;
import com.fusion.entity.WorkerProfile;
import com.fusion.entity.enums.Role;
import com.fusion.entity.enums.SkillCategory;
import com.fusion.entity.enums.WorkerAvailabilityStatus;
import com.fusion.repository.UserRepository;
import com.fusion.repository.WorkerProfileRepository;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.AuthenticationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.util.Map;

@Service
public class AuthService {

    private static final String TOKEN_TYPE = "Bearer";

    private final UserRepository userRepository;
    private final WorkerProfileRepository workerProfileRepository;
    private final org.springframework.security.crypto.password.PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final AuthenticationManager authenticationManager;

    public AuthService(
            UserRepository userRepository,
            WorkerProfileRepository workerProfileRepository,
            org.springframework.security.crypto.password.PasswordEncoder passwordEncoder,
            JwtService jwtService,
            AuthenticationManager authenticationManager) {
        this.userRepository = userRepository;
        this.workerProfileRepository = workerProfileRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.authenticationManager = authenticationManager;
    }

    @Transactional
    public AuthResponse register(RegisterRequest request) {
        if (userRepository.existsByEmail(request.getEmail())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Email already registered");
        }

        Role role = request.getRole() == null ? Role.CUSTOMER : request.getRole();
        if (role == Role.COOP_ADMIN) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Cannot register as COOP_ADMIN");
        }

        User user = User.builder()
                .fullName(request.getFullName())
                .email(request.getEmail())
                .phone(request.getPhone())
                .password(passwordEncoder.encode(request.getPassword()))
                .role(role)
                .build();

        User saved = userRepository.save(user);
        if (role == Role.WORKER) {
            workerProfileRepository.save(workerProfile(saved, request));
        }
        String token = jwtService.generateToken(saved.getEmail(), saved.getRole().name());
        return toAuthResponse(token, saved);
    }

    public AuthResponse login(LoginRequest request) {
        try {
            authenticationManager.authenticate(
                    new UsernamePasswordAuthenticationToken(request.getEmail(), request.getPassword()));
        } catch (AuthenticationException ex) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid email or password");
        }

        User user = userRepository.findByEmail(request.getEmail())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Invalid email or password"));

        String token = jwtService.generateToken(user.getEmail(), user.getRole().name());
        return toAuthResponse(token, user);
    }

    public Map<String, String> getProfile(String email) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "User not found"));
        return profile(user);
    }

    @Transactional
    public Map<String, String> updateProfile(String email, UpdateProfileRequest request) {
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "User not found"));

        if (request.getFullName() != null) {
            user.setFullName(request.getFullName());
        }
        if (request.getPhone() != null) {
            user.setPhone(request.getPhone());
        }

        return profile(userRepository.save(user));
    }

    private Map<String, String> profile(User user) {
        return Map.of(
                "email", user.getEmail(),
                "fullName", user.getFullName(),
                "phone", user.getPhone());
    }

    private WorkerProfile workerProfile(User user, RegisterRequest request) {
        String serviceArea = request.getServiceArea();
        if (serviceArea == null || serviceArea.isBlank()) {
            serviceArea = "Unspecified";
        }
        return WorkerProfile.builder()
                .user(user)
                .skillCategory(request.getSkillCategory() != null ? request.getSkillCategory() : SkillCategory.CLEANING)
                .hourlyRate(request.getHourlyRate() != null ? request.getHourlyRate() : BigDecimal.ZERO)
                .availabilityStatus(WorkerAvailabilityStatus.AVAILABLE)
                .equityPoints(0)
                .rating(0.0)
                .experienceYears(request.getExperienceYears() != null ? request.getExperienceYears() : 0)
                .serviceArea(serviceArea)
                .build();
    }

    private AuthResponse toAuthResponse(String token, User user) {
        return new AuthResponse(
                token,
                TOKEN_TYPE,
                user.getId(),
                user.getEmail(),
                user.getRole().name());
    }
}
