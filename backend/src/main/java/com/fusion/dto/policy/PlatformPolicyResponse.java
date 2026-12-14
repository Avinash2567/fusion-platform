package com.fusion.dto.policy;

import java.math.BigDecimal;

public class PlatformPolicyResponse {

    private Long id;
    private BigDecimal platformFeePercent;
    private BigDecimal workerPayoutPercent;
    private BigDecimal welfarePoolPercent;
    private Integer escrowAutoReleaseHours;
    private Integer disputeWindowDays;
    private Boolean workerSelfSignupEnabled;
    private Boolean aiFallbackEnabled;

    public PlatformPolicyResponse() {
    }

    public PlatformPolicyResponse(
            Long id,
            BigDecimal platformFeePercent,
            BigDecimal workerPayoutPercent,
            BigDecimal welfarePoolPercent,
            Integer escrowAutoReleaseHours,
            Integer disputeWindowDays,
            Boolean workerSelfSignupEnabled,
            Boolean aiFallbackEnabled) {
        this.id = id;
        this.platformFeePercent = platformFeePercent;
        this.workerPayoutPercent = workerPayoutPercent;
        this.welfarePoolPercent = welfarePoolPercent;
        this.escrowAutoReleaseHours = escrowAutoReleaseHours;
        this.disputeWindowDays = disputeWindowDays;
        this.workerSelfSignupEnabled = workerSelfSignupEnabled;
        this.aiFallbackEnabled = aiFallbackEnabled;
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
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
