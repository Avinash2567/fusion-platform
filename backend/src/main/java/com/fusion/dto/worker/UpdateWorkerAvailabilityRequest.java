package com.fusion.dto.worker;

import com.fusion.entity.enums.WorkerAvailabilityStatus;
import jakarta.validation.constraints.NotNull;

public class UpdateWorkerAvailabilityRequest {

    @NotNull(message = "Availability status is required")
    private WorkerAvailabilityStatus availabilityStatus;

    public UpdateWorkerAvailabilityRequest() {
    }

    public UpdateWorkerAvailabilityRequest(WorkerAvailabilityStatus availabilityStatus) {
        this.availabilityStatus = availabilityStatus;
    }

    public WorkerAvailabilityStatus getAvailabilityStatus() {
        return availabilityStatus;
    }

    public void setAvailabilityStatus(WorkerAvailabilityStatus availabilityStatus) {
        this.availabilityStatus = availabilityStatus;
    }
}
