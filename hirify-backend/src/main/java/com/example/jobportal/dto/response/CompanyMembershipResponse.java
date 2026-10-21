package com.example.jobportal.dto.response;

import com.example.jobportal.entity.CompanyRecruiterRole;
import com.example.jobportal.entity.CompanyRecruiterStatus;
import lombok.*;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class CompanyMembershipResponse {
    private Long membershipId;
    private Long companyId;
    private String name;
    private String logoUrl;
    private String website;
    private String address;
    private String description;
    private String companySize;
    private CompanyRecruiterRole role;
    private CompanyRecruiterStatus status; // Trạng thái tham gia HR của tài khoản
    private String companyStatus; // Trạng thái phê duyệt của Công ty (PENDING, APPROVED, REJECTED)
}