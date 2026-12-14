package com.fusion.dto.certificate;

import com.fusion.entity.enums.CertificateStatus;

import java.time.LocalDateTime;

public class WorkerCertificateResponse {

    private Long id;
    private Long workerId;
    private String workerName;
    private String title;
    private String issuer;
    private String referenceCode;
    private String fileName;
    private CertificateStatus status;
    private LocalDateTime createdAt;

    public WorkerCertificateResponse() {
    }

    public WorkerCertificateResponse(
            Long id,
            Long workerId,
            String workerName,
            String title,
            String issuer,
            String referenceCode,
            String fileName,
            CertificateStatus status,
            LocalDateTime createdAt) {
        this.id = id;
        this.workerId = workerId;
        this.workerName = workerName;
        this.title = title;
        this.issuer = issuer;
        this.referenceCode = referenceCode;
        this.fileName = fileName;
        this.status = status;
        this.createdAt = createdAt;
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public Long getWorkerId() { return workerId; }
    public void setWorkerId(Long workerId) { this.workerId = workerId; }
    public String getWorkerName() { return workerName; }
    public void setWorkerName(String workerName) { this.workerName = workerName; }
    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }
    public String getIssuer() { return issuer; }
    public void setIssuer(String issuer) { this.issuer = issuer; }
    public String getReferenceCode() { return referenceCode; }
    public void setReferenceCode(String referenceCode) { this.referenceCode = referenceCode; }
    public String getFileName() { return fileName; }
    public void setFileName(String fileName) { this.fileName = fileName; }
    public CertificateStatus getStatus() { return status; }
    public void setStatus(CertificateStatus status) { this.status = status; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
}
