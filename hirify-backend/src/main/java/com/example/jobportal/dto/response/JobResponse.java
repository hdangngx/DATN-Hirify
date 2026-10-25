package com.example.jobportal.dto.response;

import com.example.jobportal.dto.request.CompanyDTO;
import com.example.jobportal.entity.JobCategory;
import com.example.jobportal.entity.JobStatus;
import com.example.jobportal.entity.JobType;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.Set;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class JobResponse {
    private Long id;
    private String title;
    private String description;
    private String requirements;
    private String benefits; // 👈 Bổ sung
    private String level;    // 👈 Bổ sung
    private String location;
    private JobCategory category;
    private JobType jobType;
    private BigDecimal minSalary;
    private BigDecimal maxSalary;
    private JobStatus status;
    private LocalDate deadline;
    private CompanyDTO company;
    private Set<SkillResponse> skills;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
    // Bổ sung các trường đánh giá độ tin cậy AI (Giữ nguyên toàn bộ các trường cũ)
    private String riskLevel;     // SAFE, SUSPICIOUS, MALICIOUS
    private Double trustScore;    // Điểm tin cậy từ 0 - 100%
    private String aiWarning;     // Chi tiết cảnh báo AI (ví dụ: "Phát hiện từ khóa nghi vấn / Prompt Injection")
}