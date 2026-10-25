package com.example.jobportal.service;

import com.example.jobportal.dto.request.SkillRequest;
import com.example.jobportal.dto.response.AdminChatLogResponse;
import com.example.jobportal.dto.response.AdminDashboardResponse;
import com.example.jobportal.dto.response.CompanyPublicResponse;
import com.example.jobportal.dto.response.JobResponse;
import com.example.jobportal.dto.response.SkillResponse;
import com.example.jobportal.dto.response.UserAdminResponse;
import org.springframework.data.domain.Page;

import java.util.List;

public interface AdminService {
    AdminDashboardResponse getDashboardStats();
    Page<UserAdminResponse> getAllUsers(int page, int size);
    UserAdminResponse toggleUserActiveStatus(Long userId);
    List<SkillResponse> getAllSkills();
    SkillResponse getSkillById(Long id);
    SkillResponse createSkill(SkillRequest request);
    SkillResponse updateSkill(Long id, SkillRequest request);
    void deleteSkill(Long id);
    Page<JobResponse> getJobs(String status, String keyword, int page, int size);
    Page<JobResponse> getPendingJobs(int page, int size);
    JobResponse approveJob(Long jobId);
    JobResponse rejectJob(Long jobId, String reason);
    void deleteJob(Long jobId);
    Page<CompanyPublicResponse> getAllCompanies(String keyword, String status, int page, int size);
    CompanyPublicResponse approveCompany(Long companyId);
    CompanyPublicResponse rejectCompany(Long companyId, String reason);
    void deleteCompany(Long companyId);

    // BỔ SUNG 3.1: Lấy danh sách nhật ký trò chuyện AI toàn hệ thống cho Admin
    Page<AdminChatLogResponse> getChatLogs(String keyword, int page, int size);
}