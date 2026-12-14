package com.fusion.entity;

import jakarta.persistence.*;
import lombok.*;

import java.math.BigDecimal;

@Entity
@Table(name = "platform_policies")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class PlatformPolicy {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, precision = 5, scale = 2)
    @Builder.Default
    private BigDecimal platformFeePercent = new BigDecimal("10.00");

    @Column(nullable = false, precision = 5, scale = 2)
    @Builder.Default
    private BigDecimal workerPayoutPercent = new BigDecimal("90.00");

    @Column(nullable = false, precision = 5, scale = 2)
    @Builder.Default
    private BigDecimal welfarePoolPercent = new BigDecimal("2.00");

    @Column(nullable = false)
    @Builder.Default
    private Integer escrowAutoReleaseHours = 48;

    @Column(nullable = false)
    @Builder.Default
    private Integer disputeWindowDays = 7;

    @Column(nullable = false)
    @Builder.Default
    private Boolean workerSelfSignupEnabled = true;

    @Column(nullable = false)
    @Builder.Default
    private Boolean aiFallbackEnabled = true;
}
