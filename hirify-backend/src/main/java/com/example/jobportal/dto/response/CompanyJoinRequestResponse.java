package com.example.jobportal.dto.response;

import com.example.jobportal.entity.CompanyRecruiterRole;
import com.example.jobportal.entity.CompanyRecruiterStatus;
import lombok.*;

import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CompanyJoinRequestResponse {

    private Long membershipId;

    private Long recruiterId;

    private String recruiterName;

    private String recruiterEmail;

    private Long companyId;

    private String companyName;

    private CompanyRecruiterRole role;

    private CompanyRecruiterStatus status;

    private LocalDateTime requestedAt;
}