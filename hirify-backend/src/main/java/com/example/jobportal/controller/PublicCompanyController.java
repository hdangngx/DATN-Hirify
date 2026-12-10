package com.example.jobportal.controller;

import com.example.jobportal.dto.response.ApiResponse;
import com.example.jobportal.dto.response.CompanyPublicResponse;
import com.example.jobportal.dto.response.JobResponse;
import com.example.jobportal.service.JobService;
import com.example.jobportal.service.PublicCompanyService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/companies")
@RequiredArgsConstructor
public class PublicCompanyController {

    private final PublicCompanyService publicCompanyService;
    private final JobService jobService;

    @GetMapping
    public ResponseEntity<
            ApiResponse<Page<CompanyPublicResponse>>
            > getCompanies(
            @RequestParam(defaultValue = "")
            String keyword,
            @RequestParam(defaultValue = "0")
            int page,
            @RequestParam(defaultValue = "12")
            int size
    ) {
        return ResponseEntity.ok(
                ApiResponse.success(
                        publicCompanyService
                                .getCompanies(keyword, page, size)
                )
        );
    }

    @GetMapping("/{companyId}")
    public ResponseEntity<
            ApiResponse<CompanyPublicResponse>
            > getCompanyById(
            @PathVariable Long companyId
    ) {
        return ResponseEntity.ok(
                ApiResponse.success(
                        publicCompanyService
                                .getCompanyById(
                                        companyId
                                )
                )
        );
    }

    @GetMapping("/{companyId}/jobs")
    public ResponseEntity<
            ApiResponse<Page<JobResponse>>
            > getCompanyJobs(
            @PathVariable Long companyId,
            @RequestParam(defaultValue = "0")
            int page,
            @RequestParam(defaultValue = "10")
            int size
    ) {
        return ResponseEntity.ok(
                ApiResponse.success(
                        jobService
                                .getPublishedJobsByCompany(
                                        companyId,
                                        page,
                                        size
                                )
                )
        );
    }
}