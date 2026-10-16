package com.example.jobportal.service;

import com.example.jobportal.dto.response.CompanyPublicResponse;

import java.util.List;

public interface PublicCompanyService {

    List<CompanyPublicResponse> getCompanies(
            String keyword
    );

    CompanyPublicResponse getCompanyById(
            Long companyId
    );
}