package com.example.jobportal.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CompanyPublicResponse {
    private Long id;
    private String name;
    private String logoUrl;
    private String website;
    private String address;
    private String description;
    private String companySize;
    private String status;
    private long openJobs;
    private String riskLevel;     // SAFE, SUSPICIOUS, MALICIOUS
    private Double trustScore;    // Điểm tin cậy từ 0 - 100%
    private String aiWarning;     // Chi tiết cảnh báo AI
}