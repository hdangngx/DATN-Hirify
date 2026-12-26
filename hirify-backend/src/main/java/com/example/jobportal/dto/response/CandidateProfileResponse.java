package com.example.jobportal.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.math.BigDecimal;
import java.util.Set;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CandidateProfileResponse {
    private Long id;
    private Long userId;
    private String fullName;
    private String email;
    private String phoneNumber;
    private String location;
    private String headline;
    private String desiredPosition; // Bổ sung Vị trí mong muốn
    private String summary;
    private Integer experienceYears; // Số năm kinh nghiệm
    private BigDecimal expectedSalary; // Mức lương mong muốn tối thiểu (VNĐ/tháng)
    private String resumeUrl;
    private String portfolioUrl;
    private Set<SkillResponse> skills; // Danh sách Kỹ năng
}