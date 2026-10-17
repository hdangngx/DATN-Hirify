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
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/admin")
@RequiredArgsConstructor
public class AdminController {

    private final AdminService adminService;

    @GetMapping("/jobs")
    public ResponseEntity<ApiResponse<Page<JobResponse>>> getJobs(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "50") int size) {
        return ResponseEntity.ok(ApiResponse.success(adminService.getJobs(page, size)));
    }

    @GetMapping("/companies")
    public ResponseEntity<ApiResponse<Page<CompanyPublicResponse>>> getAllCompanies(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "50") int size) {
        return ResponseEntity.ok(ApiResponse.success(adminService.getAllCompanies(page, size)));
    }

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

    @GetMapping("/dashboard/stats")
    public ResponseEntity<ApiResponse<AdminDashboardResponse>> getDashboardStats() {
        return ResponseEntity.ok(ApiResponse.success(adminService.getDashboardStats()));
    }
}