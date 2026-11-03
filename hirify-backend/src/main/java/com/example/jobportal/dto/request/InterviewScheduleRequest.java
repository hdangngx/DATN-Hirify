package com.example.jobportal.dto.request;

import jakarta.validation.constraints.Future;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class InterviewScheduleRequest {

    @NotNull(message = "Thời gian phỏng vấn không được để trống")
    @Future(message = "Thời gian phỏng vấn phải ở trong tương lai")
    private LocalDateTime interviewTime;

    @NotBlank(message = "Địa điểm hoặc đường dẫn họp trực tuyến không được để trống")
    private String locationOrLink;

    private String interviewerName;

    private String notes;
}