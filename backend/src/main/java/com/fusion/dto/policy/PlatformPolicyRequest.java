package com.fusion.dto.policy;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

import java.math.BigDecimal;

public class PlatformPolicyRequest {

    @NotNull
    @DecimalMin("0.0")
    @DecimalMax("100.0")
    private BigDecimal platformFeePercent;

    @NotNull
    @DecimalMin("0.0")
    @DecimalMax("100.0")
    private BigDecimal workerPayoutPercent;

    @NotNull
    @DecimalMin("0.0")
    @DecimalMax("100.0")
    private BigDecimal welfarePoolPercent;

    @NotNull
    @Min(0)
    private Integer escrowAutoReleaseHours;

    @NotNull
    @Min(0)
    private Integer disputeWindowDays;

    @NotNull
    private Boolean workerSelfSignupEnabled;

    @NotNull
    private Boolean aiFallbackEnabled;

    public PlatformPolicyRequest() {
    }

    public BigDecimal getPlatformFeePercent() { return platformFeePercent; }
    public void setPlatformFeePercent(BigDecimal platformFeePercent) { this.platformFeePercent = platformFeePercent; }
    public BigDecimal getWorkerPayoutPercent() { return workerPayoutPercent; }
    public void setWorkerPayoutPercent(BigDecimal workerPayoutPercent) { this.workerPayoutPercent = workerPayoutPercent; }
    public BigDecimal getWelfarePoolPercent() { return welfarePoolPercent; }
    public void setWelfarePoolPercent(BigDecimal welfarePoolPercent) { this.welfarePoolPercent = welfarePoolPercent; }
    public Integer getEscrowAutoReleaseHours() { return escrowAutoReleaseHours; }
    public void setEscrowAutoReleaseHours(Integer escrowAutoReleaseHours) { this.escrowAutoReleaseHours = escrowAutoReleaseHours; }
    public Integer getDisputeWindowDays() { return disputeWindowDays; }
    public void setDisputeWindowDays(Integer disputeWindowDays) { this.disputeWindowDays = disputeWindowDays; }
    public Boolean getWorkerSelfSignupEnabled() { return workerSelfSignupEnabled; }
    public void setWorkerSelfSignupEnabled(Boolean workerSelfSignupEnabled) { this.workerSelfSignupEnabled = workerSelfSignupEnabled; }
    public Boolean getAiFallbackEnabled() { return aiFallbackEnabled; }
    public void setAiFallbackEnabled(Boolean aiFallbackEnabled) { this.aiFallbackEnabled = aiFallbackEnabled; }
}
