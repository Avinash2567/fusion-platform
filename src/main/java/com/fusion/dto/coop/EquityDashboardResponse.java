package com.fusion.dto.coop;

import java.math.BigDecimal;
import java.util.List;

public class EquityDashboardResponse {
    private Long workerId;
    private BigDecimal currentEquity;
    private BigDecimal totalEarned;
    private BigDecimal totalRedeemed;
    private List<EquityTransactionResponse> recentTransactions;

    public EquityDashboardResponse() {}

    public EquityDashboardResponse(Long workerId, BigDecimal currentEquity, BigDecimal totalEarned,
                                   BigDecimal totalRedeemed, List<EquityTransactionResponse> recentTransactions) {
        this.workerId = workerId;
        this.currentEquity = currentEquity;
        this.totalEarned = totalEarned;
        this.totalRedeemed = totalRedeemed;
        this.recentTransactions = recentTransactions;
    }

    public Long getWorkerId() { return workerId; }
    public void setWorkerId(Long workerId) { this.workerId = workerId; }
    public BigDecimal getCurrentEquity() { return currentEquity; }
    public void setCurrentEquity(BigDecimal currentEquity) { this.currentEquity = currentEquity; }
    public BigDecimal getTotalEarned() { return totalEarned; }
    public void setTotalEarned(BigDecimal totalEarned) { this.totalEarned = totalEarned; }
    public BigDecimal getTotalRedeemed() { return totalRedeemed; }
    public void setTotalRedeemed(BigDecimal totalRedeemed) { this.totalRedeemed = totalRedeemed; }
    public List<EquityTransactionResponse> getRecentTransactions() { return recentTransactions; }
    public void setRecentTransactions(List<EquityTransactionResponse> recentTransactions) { this.recentTransactions = recentTransactions; }
}
