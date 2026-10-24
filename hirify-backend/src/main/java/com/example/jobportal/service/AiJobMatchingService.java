package com.example.jobportal.service;

import com.example.jobportal.dto.response.CandidateRecommendationResponse;
import com.example.jobportal.dto.response.JobRecommendationResponse;
import org.springframework.data.domain.Page;

public interface AiJobMatchingService {
    /**
     * Lấy danh sách tin tuyển dụng được AI phân tích và gợi ý cho Ứng viên
     */
    Page<JobRecommendationResponse> getRecommendedJobs(String userEmail, int page, int size);

    /**
     * Phân tích chi tiết điểm phù hợp giữa Ứng viên và một công việc cụ thể theo ID
     */
    JobRecommendationResponse getJobMatchDetail(String userEmail, Long jobId);

    /**
     * Gợi ý danh sách Ứng viên phù hợp cho 1 bài đăng tuyển dụng cụ thể dành cho Nhà tuyển dụng
     */
    Page<CandidateRecommendationResponse> getRecommendedCandidatesForJob(
            String recruiterEmail, Long companyId, Long jobId, int page, int size
    );
}