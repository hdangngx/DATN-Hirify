package com.example.jobportal.dto.request;

import com.example.jobportal.entity.ApplicationStatus;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class ApplicationStatusUpdateRequest {
    @NotNull(message = "Trạng thái ứng tuyển không được để trống")
    private ApplicationStatus status;
}