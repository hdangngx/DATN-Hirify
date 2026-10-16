package com.example.jobportal.controller;

import com.example.jobportal.dto.request.SkillRequest;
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
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/admin")
@RequiredArgsConstructor
public class AdminController {

    private final AdminService adminService;

    // 1. Dashboard Thống kê
    @GetMapping("/dashboard")
    public ResponseEntity<ApiResponse<AdminDashboardResponse>> getDashboardStats() {
        AdminDashboardResponse stats = adminService.getDashboardStats();
        return ResponseEntity.ok(ApiResponse.success(stats));
    }

    // 2. Quản lý Người dùng
    @GetMapping("/users")
    public ResponseEntity<ApiResponse<Page<UserAdminResponse>>> getAllUsers(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size) {
        Page<UserAdminResponse> users = adminService.getAllUsers(page, size);
        return ResponseEntity.ok(ApiResponse.success(users));
    }

    @PatchMapping("/users/{id}/toggle-status")
    public ResponseEntity<ApiResponse<UserAdminResponse>> toggleUserActiveStatus(@PathVariable Long id) {
        UserAdminResponse user = adminService.toggleUserActiveStatus(id);
        String message = user.getIsActive() ? "Mở khóa tài khoản thành công" : "Khóa tài khoản thành công";
        return ResponseEntity.ok(ApiResponse.success(message, user));
    }

    // 3. Quản lý Tin tuyển dụng cho Admin
    @GetMapping("/jobs")
    public ResponseEntity<ApiResponse<Page<JobResponse>>> getJobs(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "50") int size) {
        Page<JobResponse> jobs = adminService.getJobs(page, size);
        return ResponseEntity.ok(ApiResponse.success(jobs));
    }

    // 4. Quản lý Công ty cho Admin
    @GetMapping("/companies")
    public ResponseEntity<ApiResponse<Page<CompanyPublicResponse>>> getCompanies(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "50") int size) {
        Page<CompanyPublicResponse> companies = adminService.getAllCompanies(page, size);
        return ResponseEntity.ok(ApiResponse.success(companies));
    }

    // 5. Quản lý Danh mục Ngành nghề / Kỹ năng (Skills)
    @PostMapping("/skills")
    public ResponseEntity<ApiResponse<SkillResponse>> createSkill(@Valid @RequestBody SkillRequest request) {
        SkillResponse skill = adminService.createSkill(request);
        return ResponseEntity.ok(ApiResponse.success("Thêm kỹ năng mới thành công", skill));
    }

    @PutMapping("/skills/{id}")
    public ResponseEntity<ApiResponse<SkillResponse>> updateSkill(
            @PathVariable Long id,
            @Valid @RequestBody SkillRequest request) {
        SkillResponse skill = adminService.updateSkill(id, request);
        return ResponseEntity.ok(ApiResponse.success("Cập nhật kỹ năng thành công", skill));
    }

    @DeleteMapping("/skills/{id}")
    public ResponseEntity<ApiResponse<Void>> deleteSkill(@PathVariable Long id) {
        adminService.deleteSkill(id);
        return ResponseEntity.ok(ApiResponse.success("Xóa kỹ năng thành công", null));
    }
}