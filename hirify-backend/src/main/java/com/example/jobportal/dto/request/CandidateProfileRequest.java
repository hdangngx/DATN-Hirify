package com.example.jobportal.dto.request;

import jakarta.validation.constraints.Positive;
import lombok.Data;
import java.math.BigDecimal;
import java.util.Set;

@Data
public class CandidateProfileRequest {
    private String fullName;
    private String headline;
    private String desiredPosition; // Bổ sung Vị trí mong muốn
    private String summary;
    private Integer experienceYears; // Số năm kinh nghiệm
    @Positive(message = "Mức lương mong muốn phải lớn hơn 0 VNĐ/tháng")
    private BigDecimal expectedSalary; // Mức lương mong muốn tối thiểu (VNĐ/tháng)
    private String location;
    private String phoneNumber;
    private String resumeUrl;
    private String portfolioUrl;
    private Set<Long> skillIds;     // Tập ID Kỹ năng
}