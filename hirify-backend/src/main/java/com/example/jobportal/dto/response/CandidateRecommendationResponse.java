package com.example.jobportal.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CandidateRecommendationResponse {
    private CandidateProfileResponse candidate;
    private Integer matchScore;
    private List<String> matchReasons;
    private Double skillMatchScore;
    private Double locationMatchScore;
    private Double titleCategoryMatchScore;
    private Double salaryMatchScore; // BỔ SUNG: Điểm khớp mức lương (10%)
    private Double experienceMatchScore;
    private Boolean hasApplied;
    private Boolean canViewCv;
    private String jobTitle; // Vị trí tin tuyển dụng ứng tuyển
}