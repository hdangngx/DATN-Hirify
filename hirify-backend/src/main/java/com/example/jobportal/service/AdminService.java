package com.example.jobportal.service;

import com.example.jobportal.dto.request.SkillRequest;
import com.example.jobportal.dto.response.AdminDashboardResponse;
import com.example.jobportal.dto.response.SkillResponse;
import com.example.jobportal.dto.response.UserAdminResponse;
import org.springframework.data.domain.Page;

public interface AdminService {
    // 1. Dashboard Thống kê
    AdminDashboardResponse getDashboardStats();

    // 2. Quản lý Người dùng (Khóa/Mở tài khoản)
    Page<UserAdminResponse> getAllUsers(int page, int size);
    UserAdminResponse toggleUserActiveStatus(Long userId);

    // 3. Quản lý Danh mục Ngành nghề/Kỹ năng
    SkillResponse createSkill(SkillRequest request);
    SkillResponse updateSkill(Long skillId, SkillRequest request);
    void deleteSkill(Long skillId);
}