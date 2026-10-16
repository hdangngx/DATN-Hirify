package com.example.jobportal.service;

import com.example.jobportal.dto.request.ApplicationStatusUpdateRequest;
import com.example.jobportal.dto.request.ApplyJobRequest;
import com.example.jobportal.dto.response.ApplicationHistoryResponse;
import org.springframework.data.domain.Page;

public interface ApplicationService {

    ApplicationHistoryResponse applyJob(
            String candidateEmail,
            ApplyJobRequest request
    );

    Page<ApplicationHistoryResponse> getMyApplications(
            String candidateEmail,
            int page,
            int size
    );

    Page<ApplicationHistoryResponse> getApplicationsByCompany(
            String recruiterEmail,
            Long companyId,
            int page,
            int size
    );

    Page<ApplicationHistoryResponse> getApplicationsByJob(
            String recruiterEmail,
            Long companyId,
            Long jobId,
            int page,
            int size
    );

    ApplicationHistoryResponse updateApplicationStatus(
            String recruiterEmail,
            Long companyId,
            Long applicationId,
            ApplicationStatusUpdateRequest request
    );
}
