package com.example.jobportal.service;

import com.example.jobportal.dto.response.CompanyPublicResponse;
import org.springframework.data.domain.Page;

public interface PublicCompanyService {

    Page<CompanyPublicResponse> getCompanies(
            String keyword,
            int page,
            int size
    );

    CompanyPublicResponse getCompanyById(
            Long companyId
    );
}