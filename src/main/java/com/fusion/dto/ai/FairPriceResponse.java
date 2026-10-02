package com.fusion.dto.ai;

import java.math.BigDecimal;
import java.util.List;

public class FairPriceResponse {
    private BigDecimal suggestedHourlyRate;
    private BigDecimal estimatedTotal;
    private String reasoning;
    private List<String> assumptions;

    public FairPriceResponse() {}
    public FairPriceResponse(BigDecimal suggestedHourlyRate, BigDecimal estimatedTotal, String reasoning, List<String> assumptions) {
        this.suggestedHourlyRate = suggestedHourlyRate;
        this.estimatedTotal = estimatedTotal;
        this.reasoning = reasoning;
        this.assumptions = assumptions;
    }

    public BigDecimal getSuggestedHourlyRate() { return suggestedHourlyRate; }
    public void setSuggestedHourlyRate(BigDecimal suggestedHourlyRate) { this.suggestedHourlyRate = suggestedHourlyRate; }
    public BigDecimal getEstimatedTotal() { return estimatedTotal; }
    public void setEstimatedTotal(BigDecimal estimatedTotal) { this.estimatedTotal = estimatedTotal; }
    public String getReasoning() { return reasoning; }
    public void setReasoning(String reasoning) { this.reasoning = reasoning; }
    public List<String> getAssumptions() { return assumptions; }
    public void setAssumptions(List<String> assumptions) { this.assumptions = assumptions; }
}
