package com.fusion.dto.welfare;

import com.fusion.entity.enums.WelfareClaimType;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;

public class CreateWelfareClaimRequest {

    @NotNull(message = "Claim type is required")
    private WelfareClaimType claimType;

    @NotNull(message = "Amount is required")
    @DecimalMin(value = "0.01", message = "Amount must be greater than zero")
    private BigDecimal amount;

    @NotBlank(message = "Description is required")
    @Size(max = 1000, message = "Description must be at most 1000 characters")
    private String description;

    public CreateWelfareClaimRequest() {
    }

    public WelfareClaimType getClaimType() {
        return claimType;
    }

    public void setClaimType(WelfareClaimType claimType) {
        this.claimType = claimType;
    }

    public BigDecimal getAmount() {
        return amount;
    }

    public void setAmount(BigDecimal amount) {
        this.amount = amount;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }
}
