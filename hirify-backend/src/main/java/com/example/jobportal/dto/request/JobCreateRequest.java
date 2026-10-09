package com.example.jobportal.dto.request;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Set;

@Data
public class JobCreateRequest {
    @NotBlank(message = "Tiêu đề công việc không được để trống")
    private String title;

    @NotBlank(message = "Mô tả công việc không được để trống")
    private String description;

    private String requirements;
    private String benefits;

    @NotBlank(message = "Địa điểm không được để trống")
    private String location;

    private BigDecimal minSalary;
    private BigDecimal maxSalary;
    private LocalDate deadline;
    private Set<Long> skillIds;
}