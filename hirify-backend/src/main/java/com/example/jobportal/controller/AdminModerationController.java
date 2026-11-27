package com.example.jobportal.controller;

import com.example.jobportal.dto.response.ApiResponse;
import com.example.jobportal.dto.response.JobResponse;
import com.example.jobportal.service.AdminService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/admin/moderation")
@RequiredArgsConstructor
public class AdminModerationController {
    private final AdminService adminService;

    // Lấy danh sách tin tuyển dụng thực sự cần kiểm duyệt (PENDING_APPROVAL)
    @GetMapping("/jobs")
    public ResponseEntity<ApiResponse<Page<JobResponse>>> getModerationJobs(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        Page<JobResponse> jobs = adminService.getPendingJobs(page, size);
        return ResponseEntity.ok(ApiResponse.success(jobs));
    }

    // Duyệt bài đăng
    @PatchMapping("/jobs/{jobId}/approve")
    public ResponseEntity<ApiResponse<JobResponse>> approveJob(@PathVariable Long jobId) {
        JobResponse job = adminService.approveJob(jobId);
        return ResponseEntity.ok(ApiResponse.success("Đã duyệt bài đăng tuyển dụng", job));
    }

    // Từ chối bài đăng
    @PatchMapping("/jobs/{jobId}/reject")
    public ResponseEntity<ApiResponse<JobResponse>> rejectJob(@PathVariable Long jobId, @RequestParam(defaultValue = "") String reason) {
        JobResponse job = adminService.rejectJob(jobId, reason);
        return ResponseEntity.ok(ApiResponse.success("Đã từ chối bài đăng", job));
    }
}