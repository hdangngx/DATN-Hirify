package com.example.jobportal.dto.request;

import lombok.Data;
import java.util.Set;

@Data
public class CandidateProfileRequest {
    private String fullName;
    private String headline;
    private String desiredPosition; // Bổ sung Vị trí mong muốn
    private String summary;
    private Integer experienceYears; // Số năm kinh nghiệm
    private String location;
    private String phoneNumber;
    private String resumeUrl;
    private String portfolioUrl;
    private Set<Long> skillIds;     // Tập ID Kỹ năng
}