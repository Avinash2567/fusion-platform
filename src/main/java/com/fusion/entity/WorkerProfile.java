package com.fusion.entity;

import com.fusion.entity.enums.SkillCategory;
import com.fusion.entity.enums.WorkerAvailabilityStatus;
import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;

@Entity
@Table(name = "worker_profiles")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class WorkerProfile {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne
    @JoinColumn(name = "user_id", nullable = false, unique = true)
    private User user;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private SkillCategory skillCategory;

    @Column(nullable = false, precision = 10, scale = 2)
    private BigDecimal hourlyRate;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private WorkerAvailabilityStatus availabilityStatus;

    @Column(nullable = false)
    @Builder.Default
    private Integer equityPoints = 0;

    @Column(nullable = false)
    @Builder.Default
    private Double rating = 0.0;

    @Column(nullable = false)
    private Integer experienceYears;

    @Column(nullable = false)
    private String serviceArea;
}
