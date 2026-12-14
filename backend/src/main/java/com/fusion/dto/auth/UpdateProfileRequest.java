package com.fusion.dto.auth;

import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class UpdateProfileRequest {

    @Size(min = 1, max = 255)
    private String fullName;

    @Size(min = 1, max = 32)
    private String phone;
}
