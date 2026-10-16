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

    // Duyệt / Từ chối bài đăng tuyển dụng (Sức khỏe, Ngành nghề đặc biệt...)
    @PatchMapping("/jobs/{jobId}/approve")
    public ResponseEntity<ApiResponse<JobResponse>> approveJob(@PathVariable Long jobId) {
        JobResponse job = adminService.approveJob(jobId);
        return ResponseEntity.ok(ApiResponse.success("Đã duyệt bài đăng tuyển dụng", job));
    }

    @PatchMapping("/jobs/{jobId}/reject")
    public ResponseEntity<ApiResponse<JobResponse>> rejectJob(@PathVariable Long jobId, @RequestParam String reason) {
        JobResponse job = adminService.rejectJob(jobId, reason);
        return ResponseEntity.ok(ApiResponse.success("Đã từ chối bài đăng", job));
    }

    // Kiểm soát & Khóa các CV giả mạo / chứa mã độc tự động
    @GetMapping("/cv-security-alerts")
    public ResponseEntity<ApiResponse<Page<Object>>> getCvSecurityAlerts(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        return ResponseEntity.ok(ApiResponse.success(adminService.getSecurityAlerts(page, size)));
    }
}