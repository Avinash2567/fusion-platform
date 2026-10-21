package com.fusion.dto.ai;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import java.math.BigDecimal;

public class FairPriceRequest {
    @NotBlank(message = "Service category is required")
    private String serviceCategory;

    @NotNull(message = "Estimated hours is required")
    @Positive(message = "Estimated hours must be positive")
    private BigDecimal estimatedHours;

    @NotBlank(message = "Location/context is required")
    private String location;

    public FairPriceRequest() {}
    public FairPriceRequest(String serviceCategory, BigDecimal estimatedHours, String location) {
        this.serviceCategory = serviceCategory;
        this.estimatedHours = estimatedHours;
        this.location = location;
    }

    public String getServiceCategory() { return serviceCategory; }
    public void setServiceCategory(String serviceCategory) { this.serviceCategory = serviceCategory; }
    public BigDecimal getEstimatedHours() { return estimatedHours; }
    public void setEstimatedHours(BigDecimal estimatedHours) { this.estimatedHours = estimatedHours; }
    public String getLocation() { return location; }
    public void setLocation(String location) { this.location = location; }
}
