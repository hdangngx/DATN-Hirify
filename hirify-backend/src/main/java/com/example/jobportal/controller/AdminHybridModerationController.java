package com.example.jobportal.controller;

import com.example.jobportal.dto.response.ApiResponse;
import com.example.jobportal.service.HybridModerationQueryService;
import com.example.jobportal.service.HybridModerationService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/admin/moderation/jobs")
@RequiredArgsConstructor
public class AdminHybridModerationController {
    private final HybridModerationService service;
    private final HybridModerationQueryService queryService;
    private final com.example.jobportal.service.CompanyVerificationService companyVerificationService;

    @GetMapping("/hybrid")
    public ApiResponse<Page<HybridModerationQueryService.JobListItem>> list(
            @RequestParam(required = false, defaultValue = "PENDING_APPROVAL") String status,
            @RequestParam(required = false, defaultValue = "ALL") String priority,
            @RequestParam(required = false, defaultValue = "ALL") String analysisState,
            @RequestParam(required = false, defaultValue = "") String keyword,
            @RequestParam(required = false, defaultValue = "createdAt") String sortBy,
            @RequestParam(required = false, defaultValue = "desc") String sortDir,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        return ApiResponse.success(queryService.listJobs(status, priority, analysisState, keyword, sortBy, sortDir, page, size));
    }

    @GetMapping("/hybrid/summary")
    public ApiResponse<HybridModerationQueryService.ModerationSummaryStats> summary() {
        return ApiResponse.success(queryService.getSummary());
    }

    @GetMapping("/hybrid/{jobId}")
    public ApiResponse<HybridModerationQueryService.JobListItem> detail(@PathVariable Long jobId) {
        return ApiResponse.success(queryService.getJobDetail(jobId));
    }

    @GetMapping("/{jobId}/company-verification")
    public ApiResponse<com.example.jobportal.service.CompanyVerificationService.CompanyVerificationResult> companyVerification(
            @PathVariable Long jobId) {
        return ApiResponse.success(companyVerificationService.verifyJob(jobId));
    }

    @PostMapping("/{jobId}/company-verification/refresh")
    public ApiResponse<com.example.jobportal.service.CompanyVerificationService.CompanyVerificationResult> refreshCompanyVerification(
            @PathVariable Long jobId) {
        return ApiResponse.success(companyVerificationService.refreshJobVerification(jobId));
    }

    @GetMapping("/{jobId}/hybrid")
    public ApiResponse<HybridModerationService.View> latest(@PathVariable Long jobId) {
        return ApiResponse.success(service.latest(jobId));
    }

    @PostMapping("/{jobId}/hybrid")
    public ApiResponse<HybridModerationService.View> analyze(@PathVariable Long jobId) {
        return ApiResponse.success(service.analyzePendingJob(jobId));
    }
}
