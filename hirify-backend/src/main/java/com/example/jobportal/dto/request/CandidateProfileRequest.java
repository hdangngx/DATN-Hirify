package com.example.jobportal.dto.request;

import lombok.Data;
import java.util.Set;

@Data
public class CandidateProfileRequest {
    private String headline;
    private String summary;
    private Integer experienceYears;
    private String resumeUrl;
    private String portfolioUrl;
    private Set<Long> skillIds; // Danh sách ID kỹ năng gán cho hồ sơ
}