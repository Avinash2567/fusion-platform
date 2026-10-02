package com.fusion.dto.worker;

import com.fusion.entity.enums.SkillCategory;
import com.fusion.entity.enums.WorkerAvailabilityStatus;

import java.math.BigDecimal;

public class WorkerResponse {

    private Long id;
    private Long userId;
    private String fullName;
    private SkillCategory skillCategory;
    private BigDecimal hourlyRate;
    private WorkerAvailabilityStatus availabilityStatus;
    private Double rating;
    private Integer experienceYears;
    private String serviceArea;

    public WorkerResponse() {
    }

    public WorkerResponse(
            Long id,
            Long userId,
            String fullName,
            SkillCategory skillCategory,
            BigDecimal hourlyRate,
            WorkerAvailabilityStatus availabilityStatus,
            Double rating,
            Integer experienceYears,
            String serviceArea) {
        this.id = id;
        this.userId = userId;
        this.fullName = fullName;
        this.skillCategory = skillCategory;
        this.hourlyRate = hourlyRate;
        this.availabilityStatus = availabilityStatus;
        this.rating = rating;
        this.experienceYears = experienceYears;
        this.serviceArea = serviceArea;
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public Long getUserId() {
        return userId;
    }

    public void setUserId(Long userId) {
        this.userId = userId;
    }

    public String getFullName() {
        return fullName;
    }

    public void setFullName(String fullName) {
        this.fullName = fullName;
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

    public WorkerAvailabilityStatus getAvailabilityStatus() {
        return availabilityStatus;
    }

    public void setAvailabilityStatus(WorkerAvailabilityStatus availabilityStatus) {
        this.availabilityStatus = availabilityStatus;
    }

    public Double getRating() {
        return rating;
    }

    public void setRating(Double rating) {
        this.rating = rating;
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
