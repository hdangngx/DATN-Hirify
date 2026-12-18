package com.example.jobportal.service;

import com.example.jobportal.dto.request.CompanyDTO;
import com.example.jobportal.dto.response.CompanyJoinRequestResponse;
import com.example.jobportal.dto.response.CompanyMembershipResponse;

import java.util.List;

public interface RecruiterCompanyService {

    List<CompanyMembershipResponse> getMyCompanies(
            String recruiterEmail
    );

    CompanyMembershipResponse createCompany(
            String recruiterEmail,
            CompanyDTO request
    );

    CompanyMembershipResponse updateCompany(String email, Long companyId, CompanyDTO request);
    List<CompanyJoinRequestResponse> getMembers(String email, Long companyId);
    void removeMember(String email, Long companyId, Long membershipId);

    List<CompanyDTO> searchCompanies(String keyword);

    CompanyJoinRequestResponse requestToJoinCompany(
            String recruiterEmail,
            Long companyId
    );

    List<CompanyJoinRequestResponse> getJoinRequests(
            String recruiterEmail,
            Long companyId
    );

    CompanyJoinRequestResponse approveJoinRequest(
            String recruiterEmail,
            Long companyId,
            Long membershipId
    );

    CompanyJoinRequestResponse rejectJoinRequest(
            String recruiterEmail,
            Long companyId,
            Long membershipId
    );

    void deleteCompany(
            String recruiterEmail,
            Long companyId
    );

    void leaveCompany(
            String recruiterEmail,
            Long companyId
    );
}