package com.fusion.dto.worker;

import com.fusion.entity.enums.SkillCategory;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;

public class UpdateWorkerProfileRequest {

    private SkillCategory skillCategory;

    @DecimalMin(value = "0.0", message = "Hourly rate must be zero or greater")
    private BigDecimal hourlyRate;

    @Min(value = 0, message = "Experience years must be zero or greater")
    private Integer experienceYears;

    @Size(max = 255, message = "Service area must be at most 255 characters")
    private String serviceArea;

    public UpdateWorkerProfileRequest() {
    }

    public SkillCategory getSkillCategory() {
        return skillCategory;
    }

    public void setSkillCategory(SkillCategory skillCategory) {
        this.skillCategory = skillCategory;
    }

    public BigDecimal getHourlyRate() {
        return hourlyRate;
    }

    public void setHourlyRate(BigDecimal hourlyRate) {
        this.hourlyRate = hourlyRate;
    }

    public Integer getExperienceYears() {
        return experienceYears;
    }

    public void setExperienceYears(Integer experienceYears) {
        this.experienceYears = experienceYears;
    }

    public String getServiceArea() {
        return serviceArea;
    }

    public void setServiceArea(String serviceArea) {
        this.serviceArea = serviceArea;
    }
}
