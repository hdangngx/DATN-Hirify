package com.example.jobportal.dto.request;

import lombok.Data;
import java.util.Set;

@Data
public class CandidateProfileRequest {
    private String fullName;
    private String headline;
    private String summary;
    private Integer experienceYears;
    private String location;     // 👈 Bổ sung Địa chỉ
    private String phoneNumber;  // 👈 Bổ sung SĐT
    private String resumeUrl;
    private String portfolioUrl;
    private Set<Long> skillIds;
}