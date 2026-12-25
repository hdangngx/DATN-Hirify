package com.example.jobportal.controller;

import com.example.jobportal.dto.request.SkillRequest;
import com.example.jobportal.dto.response.AdminChatLogResponse;
import com.example.jobportal.dto.response.AdminDashboardResponse;
import com.example.jobportal.dto.response.ApiResponse;
import com.example.jobportal.dto.response.CompanyPublicResponse;
import com.example.jobportal.dto.response.JobResponse;
import com.example.jobportal.dto.response.SkillResponse;
import com.example.jobportal.dto.response.UserAdminResponse;
import com.example.jobportal.service.AdminService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/admin")
@RequiredArgsConstructor
public class AdminController {
    private final AdminService adminService;

    // 1. Quản lý Tin tuyển dụng (Jobs)
    @GetMapping("/jobs")
    public ResponseEntity<ApiResponse<Page<JobResponse>>> getJobs(
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String keyword,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "50") int size) {
        return ResponseEntity.ok(ApiResponse.success(adminService.getJobs(status, keyword, page, size)));
    }

    @GetMapping("/moderation/jobs")
    public ResponseEntity<ApiResponse<Page<JobResponse>>> getPendingModerationJobs(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        return ResponseEntity.ok(ApiResponse.success(adminService.getPendingJobs(page, size)));
    }

    @PatchMapping({"/jobs/{jobId}/approve", "/moderation/jobs/{jobId}/approve"})
    public ResponseEntity<ApiResponse<JobResponse>> approveJob(@PathVariable Long jobId) {
        return ResponseEntity.ok(ApiResponse.success("Đã duyệt bài đăng tuyển dụng", adminService.approveJob(jobId)));
    }

    @PatchMapping({"/jobs/{jobId}/reject", "/moderation/jobs/{jobId}/reject"})
    public ResponseEntity<ApiResponse<JobResponse>> rejectJob(
            @PathVariable Long jobId,
            @RequestParam(required = false, defaultValue = "") String reason) {
        return ResponseEntity.ok(ApiResponse.success("Đã từ chối bài đăng", adminService.rejectJob(jobId, reason)));
    }

    @DeleteMapping("/jobs/{jobId}")
    public ResponseEntity<ApiResponse<Void>> deleteJob(@PathVariable Long jobId) {
        adminService.deleteJob(jobId);
        return ResponseEntity.ok(ApiResponse.success("Xóa tin tuyển dụng thành công", null));
    }

    // 2. Quản lý Doanh nghiệp (Companies)
    @GetMapping("/companies")
    public ResponseEntity<ApiResponse<Page<CompanyPublicResponse>>> getAllCompanies(
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) String status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "50") int size) {
        return ResponseEntity.ok(ApiResponse.success(adminService.getAllCompanies(keyword, status, page, size)));
    }

    @PatchMapping("/companies/{companyId}/approve")
    public ResponseEntity<ApiResponse<CompanyPublicResponse>> approveCompany(@PathVariable Long companyId) {
        return ResponseEntity.ok(ApiResponse.success("Phê duyệt công ty thành công", adminService.approveCompany(companyId)));
    }

    @PatchMapping("/companies/{companyId}/reject")
    public ResponseEntity<ApiResponse<CompanyPublicResponse>> rejectCompany(
            @PathVariable Long companyId,
            @RequestParam(required = false, defaultValue = "") String reason) {
        return ResponseEntity.ok(ApiResponse.success("Từ chối công ty thành công", adminService.rejectCompany(companyId, reason)));
    }

    @DeleteMapping("/companies/{companyId}")
    public ResponseEntity<ApiResponse<Void>> deleteCompany(@PathVariable Long companyId) {
        adminService.deleteCompany(companyId);
        return ResponseEntity.ok(ApiResponse.success("Xóa công ty thành công", null));
    }

    // 3. Quản lý Người dùng (Users)
    @GetMapping("/users")
    public ResponseEntity<ApiResponse<Page<UserAdminResponse>>> getUsers(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "50") int size) {
        return ResponseEntity.ok(ApiResponse.success(adminService.getAllUsers(page, size)));
    }

    @PatchMapping("/users/{userId}/toggle-status")
    public ResponseEntity<ApiResponse<UserAdminResponse>> toggleUserStatus(@PathVariable Long userId) {
        return ResponseEntity.ok(ApiResponse.success("Đã thay đổi trạng thái tài khoản thành công", adminService.toggleUserActiveStatus(userId)));
    }

    // 4. Quản lý Kỹ năng (Skills)
    @GetMapping("/skills")
    public ResponseEntity<ApiResponse<List<SkillResponse>>> getAllSkills() {
        List<SkillResponse> skills = adminService.getAllSkills();
        return ResponseEntity.ok(ApiResponse.success(skills));
    }

    @PostMapping("/skills")
    public ResponseEntity<ApiResponse<SkillResponse>> createSkill(@Valid @RequestBody SkillRequest request) {
        SkillResponse skill = adminService.createSkill(request);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("Tạo kỹ năng mới thành công", skill));
    }

    @PutMapping("/skills/{id}")
    public ResponseEntity<ApiResponse<SkillResponse>> updateSkill(@PathVariable Long id, @Valid @RequestBody SkillRequest request) {
        SkillResponse skill = adminService.updateSkill(id, request);
        return ResponseEntity.ok(ApiResponse.success("Cập nhật kỹ năng thành công", skill));
    }

    @DeleteMapping("/skills/{id}")
    public ResponseEntity<ApiResponse<Void>> deleteSkill(@PathVariable Long id) {
        adminService.deleteSkill(id);
        return ResponseEntity.ok(ApiResponse.success("Xóa kỹ năng thành công", null));
    }

    // 5. Thống kê Dashboard (Stats)
    @GetMapping("/dashboard/stats")
    public ResponseEntity<ApiResponse<AdminDashboardResponse>> getDashboardStats() {
        return ResponseEntity.ok(ApiResponse.success(adminService.getDashboardStats()));
    }

    // 6. Quản lý Lịch sử Chatbot AI (Chat Logs)
    @GetMapping("/chat-logs")
    public ResponseEntity<ApiResponse<Page<AdminChatLogResponse>>> getChatLogs(
            @RequestParam(required = false) String keyword,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "50") int size) {
        return ResponseEntity.ok(ApiResponse.success(adminService.getChatLogs(keyword, page, size)));
    }
}