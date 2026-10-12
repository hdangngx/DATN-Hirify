package com.example.jobportal.service;

import com.example.jobportal.dto.request.CandidateProfileRequest;
import com.example.jobportal.dto.request.ResumeRequest;
import com.example.jobportal.dto.response.CandidateProfileResponse;
import com.example.jobportal.dto.response.ResumeResponse;
import com.example.jobportal.dto.response.SkillResponse;

import java.util.List;

public interface CandidateService {
    // 1. Quản lý Hồ sơ cá nhân
    CandidateProfileResponse getMyProfile(String userEmail);
    CandidateProfileResponse updateMyProfile(String userEmail, CandidateProfileRequest request);

    // 2. Quản lý CV
    ResumeResponse createResume(String userEmail, ResumeRequest request);
    List<ResumeResponse> getMyResumes(String userEmail);
    ResumeResponse updateResume(String userEmail, Long resumeId, ResumeRequest request);
    void deleteResume(String userEmail, Long resumeId);

    // 3. Quản lý Danh sách Kỹ năng (Skill)
    List<SkillResponse> getAllSkills();
}