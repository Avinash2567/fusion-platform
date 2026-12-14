package com.fusion.dto.certificate;

import com.fusion.entity.enums.CertificateStatus;
import jakarta.validation.constraints.NotNull;

public class VerifyCertificateRequest {

    @NotNull(message = "Status is required")
    private CertificateStatus status;

    public VerifyCertificateRequest() {
    }

    public CertificateStatus getStatus() {
        return status;
    }

    public void setStatus(CertificateStatus status) {
        this.status = status;
    }
}
