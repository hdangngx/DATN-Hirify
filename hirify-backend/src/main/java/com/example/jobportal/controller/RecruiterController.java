package com.example.jobportal.controller;

import com.example.jobportal.dto.request.JobCreateRequest;
import com.example.jobportal.dto.response.ApiResponse;
import com.example.jobportal.dto.response.JobResponse;
import com.example.jobportal.security.UserPrincipal;
import com.example.jobportal.service.JobService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/recruiter")
@RequiredArgsConstructor
public class RecruiterController {

    private final JobService jobService;

    @PostMapping("/companies/{companyId}/jobs")
    public ResponseEntity<ApiResponse<JobResponse>> createJob(
            @AuthenticationPrincipal UserPrincipal userPrincipal,
            @PathVariable Long companyId,
            @Valid @RequestBody JobCreateRequest request
    ) {
        JobResponse job = jobService.createJob(
                userPrincipal.getUsername(),
                companyId,
                request
        );

        return ResponseEntity.ok(
                ApiResponse.success(
                        "Tạo tin tuyển dụng thành công",
                        job
                )
        );
    }

    @GetMapping("/companies/{companyId}/jobs")
    public ResponseEntity<ApiResponse<Page<JobResponse>>> getCompanyJobs(
            @AuthenticationPrincipal UserPrincipal userPrincipal,
            @PathVariable Long companyId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size
    ) {
        Page<JobResponse> jobs =
                jobService.getCompanyJobs(
                        userPrincipal.getUsername(),
                        companyId,
                        page,
                        size
                );

        return ResponseEntity.ok(
                ApiResponse.success(jobs)
        );
    }

    @PutMapping("/companies/{companyId}/jobs/{jobId}")
    public ResponseEntity<ApiResponse<JobResponse>> updateJob(
            @AuthenticationPrincipal UserPrincipal userPrincipal,
            @PathVariable Long companyId,
            @PathVariable Long jobId,
            @Valid @RequestBody JobCreateRequest request
    ) {
        JobResponse job = jobService.updateJob(
                userPrincipal.getUsername(),
                companyId,
                jobId,
                request
        );

        return ResponseEntity.ok(
                ApiResponse.success(
                        "Cập nhật bài đăng thành công",
                        job
                )
        );
    }

    @PatchMapping("/companies/{companyId}/jobs/{jobId}/close")
    public ResponseEntity<ApiResponse<JobResponse>> closeJob(
            @AuthenticationPrincipal UserPrincipal userPrincipal,
            @PathVariable Long companyId,
            @PathVariable Long jobId
    ) {
        JobResponse job = jobService.closeJob(
                userPrincipal.getUsername(),
                companyId,
                jobId
        );

        return ResponseEntity.ok(
                ApiResponse.success(
                        "Đã đóng tin tuyển dụng",
                        job
                )
        );
    }

    @PatchMapping("/companies/{companyId}/jobs/{jobId}/publish")
    public ResponseEntity<ApiResponse<JobResponse>> publishJob(
            @AuthenticationPrincipal UserPrincipal userPrincipal,
            @PathVariable Long companyId,
            @PathVariable Long jobId
    ) {
        JobResponse job = jobService.publishJob(
                userPrincipal.getUsername(),
                companyId,
                jobId
        );

        return ResponseEntity.ok(
                ApiResponse.success(
                        "Đã mở lại tin tuyển dụng",
                        job
                )
        );
    }
}