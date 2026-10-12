package com.example.jobportal.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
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
    private String phoneNumber;  // 👈 Bổ sung SĐT
    private String location;     // 👈 Bổ sung Địa chỉ
    private String headline;
    private String summary;
    private Integer experienceYears;
    private String resumeUrl;
    private String portfolioUrl;
    private Set<SkillResponse> skills;
}