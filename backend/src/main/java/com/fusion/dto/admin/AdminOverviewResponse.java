package com.fusion.dto.admin;

import com.fusion.entity.enums.SkillCategory;

import java.math.BigDecimal;
import java.util.List;

public class AdminOverviewResponse {

    private long userCount;
    private long workerCount;
    private long customerCount;
    private long bookingCount;
    private long openDisputes;
    private BigDecimal escrowTotal;
    private BigDecimal workerShare;
    private BigDecimal coopShare;
    private long pendingWelfareClaims;
    private long pendingCertificates;
    private List<WorkerSummary> workers;
    private List<CustomerSummary> customers;

    public AdminOverviewResponse() {
    }

    public long getUserCount() { return userCount; }
    public void setUserCount(long userCount) { this.userCount = userCount; }
    public long getWorkerCount() { return workerCount; }
    public void setWorkerCount(long workerCount) { this.workerCount = workerCount; }
    public long getCustomerCount() { return customerCount; }
    public void setCustomerCount(long customerCount) { this.customerCount = customerCount; }
    public long getBookingCount() { return bookingCount; }
    public void setBookingCount(long bookingCount) { this.bookingCount = bookingCount; }
    public long getOpenDisputes() { return openDisputes; }
    public void setOpenDisputes(long openDisputes) { this.openDisputes = openDisputes; }
    public BigDecimal getEscrowTotal() { return escrowTotal; }
    public void setEscrowTotal(BigDecimal escrowTotal) { this.escrowTotal = escrowTotal; }
    public BigDecimal getWorkerShare() { return workerShare; }
    public void setWorkerShare(BigDecimal workerShare) { this.workerShare = workerShare; }
    public BigDecimal getCoopShare() { return coopShare; }
    public void setCoopShare(BigDecimal coopShare) { this.coopShare = coopShare; }
    public long getPendingWelfareClaims() { return pendingWelfareClaims; }
    public void setPendingWelfareClaims(long pendingWelfareClaims) { this.pendingWelfareClaims = pendingWelfareClaims; }
    public long getPendingCertificates() { return pendingCertificates; }
    public void setPendingCertificates(long pendingCertificates) { this.pendingCertificates = pendingCertificates; }
    public List<WorkerSummary> getWorkers() { return workers; }
    public void setWorkers(List<WorkerSummary> workers) { this.workers = workers; }
    public List<CustomerSummary> getCustomers() { return customers; }
    public void setCustomers(List<CustomerSummary> customers) { this.customers = customers; }

    public static class WorkerSummary {
        private Long id;
        private Long userId;
        private String fullName;
        private String email;
        private SkillCategory skillCategory;

        public WorkerSummary() {
        }

        public WorkerSummary(Long id, Long userId, String fullName, String email, SkillCategory skillCategory) {
            this.id = id;
            this.userId = userId;
            this.fullName = fullName;
            this.email = email;
            this.skillCategory = skillCategory;
        }

        public Long getId() { return id; }
        public void setId(Long id) { this.id = id; }
        public Long getUserId() { return userId; }
        public void setUserId(Long userId) { this.userId = userId; }
        public String getFullName() { return fullName; }
        public void setFullName(String fullName) { this.fullName = fullName; }
        public String getEmail() { return email; }
        public void setEmail(String email) { this.email = email; }
        public SkillCategory getSkillCategory() { return skillCategory; }
        public void setSkillCategory(SkillCategory skillCategory) { this.skillCategory = skillCategory; }
    }

    public static class CustomerSummary {
        private Long id;
        private String fullName;
        private String email;
        private String phone;

        public CustomerSummary() {
        }

        public CustomerSummary(Long id, String fullName, String email, String phone) {
            this.id = id;
            this.fullName = fullName;
            this.email = email;
            this.phone = phone;
        }

        public Long getId() { return id; }
        public void setId(Long id) { this.id = id; }
        public String getFullName() { return fullName; }
        public void setFullName(String fullName) { this.fullName = fullName; }
        public String getEmail() { return email; }
        public void setEmail(String email) { this.email = email; }
        public String getPhone() { return phone; }
        public void setPhone(String phone) { this.phone = phone; }
    }
}
