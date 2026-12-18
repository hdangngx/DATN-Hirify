package com.example.jobportal.service.impl;

import com.example.jobportal.dto.response.CompanyPublicResponse;
import com.example.jobportal.entity.Company;
import com.example.jobportal.entity.JobStatus;
import com.example.jobportal.exception.ResourceNotFoundException;
import com.example.jobportal.repository.CompanyRepository;
import com.example.jobportal.repository.JobRepository;
import com.example.jobportal.service.PublicCompanyService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
@SuppressWarnings("null")
public class PublicCompanyServiceImpl implements PublicCompanyService {

    private static final int MAX_PAGE_SIZE = 100;

    private final CompanyRepository companyRepository;
    private final JobRepository jobRepository;

    @Override
    @Transactional(readOnly = true)
    public Page<CompanyPublicResponse> getCompanies(String keyword, int page, int size) {
        String searchKeyword = keyword == null ? "" : keyword.trim();
        int safePage = Math.max(page, 0);
        int safeSize = Math.min(Math.max(size, 1), MAX_PAGE_SIZE);
        Pageable pageable = PageRequest.of(safePage, safeSize, Sort.by(Sort.Direction.ASC, "name"));

        return companyRepository
                .findApprovedByNameContainingIgnoreCase(searchKeyword, pageable)
                .map(this::mapToResponse);
    }

    @Override
    @Transactional(readOnly = true)
    public CompanyPublicResponse getCompanyById(Long companyId) {
        Company company = companyRepository
                .findById(companyId)
                .filter(c -> "APPROVED".equalsIgnoreCase(c.getStatus()))
                .orElseThrow(() ->
                        new ResourceNotFoundException(
                                "Công ty",
                                "id",
                                companyId
                        )
                );

        return mapToResponse(company);
    }

    private CompanyPublicResponse mapToResponse(Company company) {
        long openJobs = jobRepository.countByCompanyIdAndStatus(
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