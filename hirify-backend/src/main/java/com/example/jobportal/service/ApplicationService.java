package com.example.jobportal.service;

import com.example.jobportal.dto.request.ApplicationStatusUpdateRequest;
import com.example.jobportal.dto.request.ApplyJobRequest;
import com.example.jobportal.dto.response.ApplicationHistoryResponse;
import org.springframework.data.domain.Page;

public interface ApplicationService {
    // 1. Ứng viên Nộp CV
    ApplicationHistoryResponse applyJob(String candidateEmail, ApplyJobRequest request);

    // 2. Ứng viên xem Lịch sử ứng tuyển
    Page<ApplicationHistoryResponse> getMyApplications(String candidateEmail, int page, int size);

    // 3. Nhà tuyển dụng xem danh sách hồ sơ nộp cho tin tuyển dụng
    Page<ApplicationHistoryResponse> getApplicationsByJob(String recruiterEmail, Long jobId, int page, int size);

    // 4. Nhà tuyển dụng cập nhật trạng thái hồ sơ
    ApplicationHistoryResponse updateApplicationStatus(String recruiterEmail, Long applicationId, ApplicationStatusUpdateRequest request);
}
