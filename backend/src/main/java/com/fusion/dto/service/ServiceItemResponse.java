package com.fusion.dto.service;

import com.fusion.entity.enums.SkillCategory;

import java.math.BigDecimal;

public class ServiceItemResponse {

    private Long id;
    private String title;
    private SkillCategory skillCategory;
    private String description;
    private BigDecimal basePrice;
    private Integer estimatedDurationMinutes;
    private Boolean active;

    public ServiceItemResponse() {
    }

    public ServiceItemResponse(
            Long id,
            String title,
            SkillCategory skillCategory,
            String description,
            BigDecimal basePrice,
            Integer estimatedDurationMinutes,
            Boolean active) {
        this.id = id;
        this.title = title;
        this.skillCategory = skillCategory;
        this.description = description;
        this.basePrice = basePrice;
        this.estimatedDurationMinutes = estimatedDurationMinutes;
        this.active = active;
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getTitle() {
        return title;
    }

    public void setTitle(String title) {
        this.title = title;
    }

    public SkillCategory getSkillCategory() {
        return skillCategory;
    }

    public void setSkillCategory(SkillCategory skillCategory) {
        this.skillCategory = skillCategory;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public BigDecimal getBasePrice() {
        return basePrice;
    }

    public void setBasePrice(BigDecimal basePrice) {
        this.basePrice = basePrice;
    }

    public Integer getEstimatedDurationMinutes() {
        return estimatedDurationMinutes;
    }

    public void setEstimatedDurationMinutes(Integer estimatedDurationMinutes) {
        this.estimatedDurationMinutes = estimatedDurationMinutes;
    }

    public Boolean getActive() {
        return active;
    }

    public void setActive(Boolean active) {
        this.active = active;
    }
}
