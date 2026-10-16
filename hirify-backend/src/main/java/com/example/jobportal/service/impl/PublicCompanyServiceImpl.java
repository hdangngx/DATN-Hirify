package com.example.jobportal.service.impl;

import com.example.jobportal.dto.response.CompanyPublicResponse;
import com.example.jobportal.entity.Company;
import com.example.jobportal.entity.JobStatus;
import com.example.jobportal.exception.ResourceNotFoundException;
import com.example.jobportal.repository.CompanyRepository;
import com.example.jobportal.repository.JobRepository;
import com.example.jobportal.service.PublicCompanyService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
@SuppressWarnings("null")
public class PublicCompanyServiceImpl
        implements PublicCompanyService {

    private final CompanyRepository companyRepository;
    private final JobRepository jobRepository;

    @Override
    @Transactional(readOnly = true)
    public List<CompanyPublicResponse> getCompanies(
            String keyword
    ) {
        String searchKeyword =
                keyword == null
                        ? ""
                        : keyword.trim();

        return companyRepository
                .findByNameContainingIgnoreCaseOrderByNameAsc(
                        searchKeyword
                )
                .stream()
                .map(this::mapToResponse)
                .toList();
    }

    @Override
    @Transactional(readOnly = true)
    public CompanyPublicResponse getCompanyById(
            Long companyId
    ) {
        Company company =
                companyRepository
                        .findById(companyId)
                        .orElseThrow(() ->
                                new ResourceNotFoundException(
                                        "Công ty",
                                        "id",
                                        companyId
                                )
                        );

        return mapToResponse(company);
    }

    private CompanyPublicResponse mapToResponse(
            Company company
    ) {
        long openJobs =
                jobRepository
                        .countByCompanyIdAndStatus(
                                company.getId(),
                                JobStatus.PUBLISHED
                        );

        return CompanyPublicResponse.builder()
                .id(company.getId())
                .name(company.getName())
                .logoUrl(company.getLogoUrl())
                .website(company.getWebsite())
                .address(company.getAddress())
                .description(company.getDescription())
                .companySize(company.getCompanySize())
                .openJobs(openJobs)
                .build();
    }
}