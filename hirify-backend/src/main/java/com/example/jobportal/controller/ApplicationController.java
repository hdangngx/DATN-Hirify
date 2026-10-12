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

    // 1. Ứng viên nộp CV (Validation chống trùng)
    @PostMapping("/apply")
    public ResponseEntity<ApiResponse<ApplicationHistoryResponse>> applyJob(
            @AuthenticationPrincipal UserPrincipal userPrincipal,
            @Valid @RequestBody ApplyJobRequest request) {
        ApplicationHistoryResponse response = applicationService.applyJob(userPrincipal.getUsername(), request);
        return ResponseEntity.ok(ApiResponse.success("Nộp CV ứng tuyển thành công!", response));
    }

    // 2. Ứng viên xem Lịch sử ứng tuyển
    @GetMapping("/my-applications")
    public ResponseEntity<ApiResponse<Page<ApplicationHistoryResponse>>> getMyApplications(
            @AuthenticationPrincipal UserPrincipal userPrincipal,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        Page<ApplicationHistoryResponse> applications = applicationService.getMyApplications(userPrincipal.getUsername(), page, size);
        return ResponseEntity.ok(ApiResponse.success(applications));
    }

    // 3. Nhà tuyển dụng xem ứng viên nộp theo Job ID
    @GetMapping("/job/{jobId}")
    public ResponseEntity<ApiResponse<Page<ApplicationHistoryResponse>>> getApplicationsByJob(
            @AuthenticationPrincipal UserPrincipal userPrincipal,
            @PathVariable Long jobId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        Page<ApplicationHistoryResponse> applications = applicationService.getApplicationsByJob(userPrincipal.getUsername(), jobId, page, size);
        return ResponseEntity.ok(ApiResponse.success(applications));
    }

    // 4. Nhà tuyển dụng cập nhật trạng thái hồ sơ (PENDING -> REVIEWING -> INTERVIEW -> ACCEPTED/REJECTED)
    @PutMapping("/{id}/status")
    public ResponseEntity<ApiResponse<ApplicationHistoryResponse>> updateApplicationStatus(
            @AuthenticationPrincipal UserPrincipal userPrincipal,
            @PathVariable Long id,
            @Valid @RequestBody ApplicationStatusUpdateRequest request) {
        ApplicationHistoryResponse response = applicationService.updateApplicationStatus(userPrincipal.getUsername(), id, request);
        return ResponseEntity.ok(ApiResponse.success("Cập nhật trạng thái hồ sơ thành công!", response));
    }
}