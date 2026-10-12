package com.example.jobportal.controller;

import com.example.jobportal.dto.request.CompanyDTO;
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

    // --- 1. Quản lý thông tin Công ty ---
    @GetMapping("/company")
    public ResponseEntity<ApiResponse<CompanyDTO>> getMyCompany(
            @AuthenticationPrincipal UserPrincipal userPrincipal) {
        CompanyDTO company = jobService.getMyCompany(userPrincipal.getUsername());
        return ResponseEntity.ok(ApiResponse.success(company));
    }

    @PutMapping("/company")
    public ResponseEntity<ApiResponse<CompanyDTO>> updateCompany(
            @AuthenticationPrincipal UserPrincipal userPrincipal,
            @Valid @RequestBody CompanyDTO companyDTO) {
        CompanyDTO updatedCompany = jobService.updateMyCompany(userPrincipal.getUsername(), companyDTO);
        return ResponseEntity.ok(ApiResponse.success("Cập nhật thông tin công ty thành công", updatedCompany));
    }

    // --- 2. Quản lý Tin tuyển dụng ---
    @PostMapping("/jobs")
    public ResponseEntity<ApiResponse<JobResponse>> createJob(
            @AuthenticationPrincipal UserPrincipal userPrincipal,
            @Valid @RequestBody JobCreateRequest request) {
        JobResponse job = jobService.createJob(userPrincipal.getUsername(), request);
        return ResponseEntity.ok(ApiResponse.success("Tạo tin tuyển dụng thành công", job));
    }

    @GetMapping("/jobs")
    public ResponseEntity<ApiResponse<Page<JobResponse>>> getMyJobs(
            @AuthenticationPrincipal UserPrincipal userPrincipal,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        Page<JobResponse> jobs = jobService.getMyJobs(userPrincipal.getUsername(), page, size);
        return ResponseEntity.ok(ApiResponse.success(jobs));
    }

    @PutMapping("/jobs/{id}")
    public ResponseEntity<ApiResponse<JobResponse>> updateJob(
            @AuthenticationPrincipal UserPrincipal userPrincipal,
            @PathVariable Long id,
            @Valid @RequestBody JobCreateRequest request) {
        JobResponse job = jobService.updateJob(userPrincipal.getUsername(), id, request);
        return ResponseEntity.ok(ApiResponse.success("Cập nhật bài đăng thành công", job));
    }

    @PatchMapping("/jobs/{id}/close")
    public ResponseEntity<ApiResponse<JobResponse>> closeJob(
            @AuthenticationPrincipal UserPrincipal userPrincipal,
            @PathVariable Long id) {
        JobResponse job = jobService.closeJob(userPrincipal.getUsername(), id);
        return ResponseEntity.ok(ApiResponse.success("Đã đóng tin tuyển dụng", job));
    }

    @PatchMapping("/jobs/{id}/publish")
    public ResponseEntity<ApiResponse<JobResponse>> publishJob(
            @AuthenticationPrincipal UserPrincipal userPrincipal,
            @PathVariable Long id) {
        JobResponse job = jobService.publishJob(userPrincipal.getUsername(), id);
        return ResponseEntity.ok(ApiResponse.success("Đã mở lại tin tuyển dụng", job));
    }
}