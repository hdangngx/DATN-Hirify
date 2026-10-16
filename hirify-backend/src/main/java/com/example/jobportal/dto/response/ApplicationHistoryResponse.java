package com.example.jobportal.dto.response;

import com.example.jobportal.entity.ApplicationStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ApplicationHistoryResponse {

    private Long id;
    private Long jobId;
    private String jobTitle;
    private String companyName;

    private String candidateName;
    private String candidateEmail;
    private Integer candidateExperienceYears;
    private String candidateLocation;

    private String resumeUrl;
    private String coverLetter;
    private ApplicationStatus status;
    private LocalDateTime appliedAt;
    private LocalDateTime updatedAt;
}
