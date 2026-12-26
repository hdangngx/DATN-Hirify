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
    private Double salaryMatchScore; // Điểm khớp mức lương (10%), null khi chưa đủ dữ liệu
    private Boolean salaryEvaluated; // true khi đủ dữ liệu lương ứng viên và tin tuyển dụng
    private String salaryReason; // Lý do đánh giá chi tiết tiêu chí mức lương
    private Double experienceMatchScore;
    private Boolean hasApplied;
    private Boolean canViewCv;
    private String jobTitle; // Vị trí tin tuyển dụng ứng tuyển
}