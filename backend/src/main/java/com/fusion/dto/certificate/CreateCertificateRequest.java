package com.fusion.dto.certificate;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public class CreateCertificateRequest {

    @NotBlank(message = "Title is required")
    @Size(max = 160)
    private String title;

    @NotBlank(message = "Issuer is required")
    @Size(max = 160)
    private String issuer;

    @NotBlank(message = "Reference code is required")
    @Size(max = 80)
    private String referenceCode;

    @NotBlank(message = "File name is required")
    @Size(max = 255)
    private String fileName;

    public CreateCertificateRequest() {
    }

    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }
    public String getIssuer() { return issuer; }
    public void setIssuer(String issuer) { this.issuer = issuer; }
    public String getReferenceCode() { return referenceCode; }
    public void setReferenceCode(String referenceCode) { this.referenceCode = referenceCode; }
    public String getFileName() { return fileName; }
    public void setFileName(String fileName) { this.fileName = fileName; }
}
