package com.example.jobportal.controller;

import com.example.jobportal.dto.request.ApplicationStatusUpdateRequest;
import com.example.jobportal.dto.request.ApplyJobRequest;
import com.example.jobportal.dto.response.ApiResponse;
import com.example.jobportal.dto.response.ApplicationHistoryResponse;
import com.example.jobportal.security.UserPrincipal;
import com.example.jobportal.service.ApplicationService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/applications")
@RequiredArgsConstructor
public class ApplicationController {

    private final ApplicationService applicationService;

    @PostMapping("/apply")
    public ResponseEntity<ApiResponse<ApplicationHistoryResponse>> applyJob(
            @AuthenticationPrincipal UserPrincipal userPrincipal,
            @Valid @RequestBody ApplyJobRequest request
    ) {
        ApplicationHistoryResponse response = applicationService.applyJob(
                userPrincipal.getUsername(),
                request
        );

        return ResponseEntity.ok(
                ApiResponse.success(
                        "Nộp CV ứng tuyển thành công!",
                        response
                )
        );
    }

    @GetMapping("/my-applications")
    public ResponseEntity<ApiResponse<Page<ApplicationHistoryResponse>>> getMyApplications(
            @AuthenticationPrincipal UserPrincipal userPrincipal,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size
    ) {
        return ResponseEntity.ok(
                ApiResponse.success(
                        applicationService.getMyApplications(
                                userPrincipal.getUsername(),
                                page,
                                size
                        )
                )
        );
    }

    @GetMapping("/companies/{companyId}")
    public ResponseEntity<ApiResponse<Page<ApplicationHistoryResponse>>> getApplicationsByCompany(
            @AuthenticationPrincipal UserPrincipal userPrincipal,
            @PathVariable Long companyId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "50") int size
    ) {
        return ResponseEntity.ok(
                ApiResponse.success(
                        applicationService.getApplicationsByCompany(
                                userPrincipal.getUsername(),
                                companyId,
                                page,
                                size
                        )
                )
        );
    }

    @GetMapping("/companies/{companyId}/jobs/{jobId}")
    public ResponseEntity<ApiResponse<Page<ApplicationHistoryResponse>>> getApplicationsByJob(
            @AuthenticationPrincipal UserPrincipal userPrincipal,
            @PathVariable Long companyId,
            @PathVariable Long jobId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size
    ) {
        return ResponseEntity.ok(
                ApiResponse.success(
                        applicationService.getApplicationsByJob(
                                userPrincipal.getUsername(),
                                companyId,
                                jobId,
                                page,
                                size
                        )
                )
        );
    }

    @PutMapping("/companies/{companyId}/{applicationId}/status")
    public ResponseEntity<ApiResponse<ApplicationHistoryResponse>> updateApplicationStatus(
            @AuthenticationPrincipal UserPrincipal userPrincipal,
            @PathVariable Long companyId,
            @PathVariable Long applicationId,
            @Valid @RequestBody ApplicationStatusUpdateRequest request
    ) {
        ApplicationHistoryResponse response = applicationService.updateApplicationStatus(
                userPrincipal.getUsername(),
                companyId,
                applicationId,
                request
        );

        return ResponseEntity.ok(
                ApiResponse.success(
                        "Cập nhật trạng thái hồ sơ thành công!",
                        response
                )
        );
    }
}
