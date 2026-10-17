package com.example.jobportal.dto.request;

import com.example.jobportal.entity.JobCategory;
import com.example.jobportal.entity.JobType;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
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
    private String benefits; // 👈 Bổ sung
    private String level;    // 👈 Bổ sung

    @NotBlank(message = "Địa điểm không được để trống")
    private String location;

    @NotNull(message = "Ngành nghề không được để trống")
    private JobCategory category;

    @NotNull(message = "Hình thức làm việc không được để trống")
    private JobType jobType;

    private BigDecimal minSalary;
    private BigDecimal maxSalary;
    private LocalDate deadline;
    private Set<Long> skillIds;
}