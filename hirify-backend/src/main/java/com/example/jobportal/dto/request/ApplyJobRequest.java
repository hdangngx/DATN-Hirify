package com.example.jobportal.dto.request;

import jakarta.validation.constraints.NotNull;
import lombok.Data;

@Data
public class ApplyJobRequest {
    @NotNull(message = "Job ID không được để trống")
    private Long jobId;

    @NotNull(message = "Resume ID không được để trống")
    private Long resumeId;

    private String coverLetter;
}