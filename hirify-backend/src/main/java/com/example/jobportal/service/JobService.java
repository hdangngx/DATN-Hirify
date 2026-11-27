package com.example.jobportal.service;

import com.example.jobportal.dto.request.JobCreateRequest;
import com.example.jobportal.dto.request.JobFilterParams;
import com.example.jobportal.dto.response.JobResponse;
import org.springframework.data.domain.Page;

public interface JobService {

    JobResponse createJob(
            String recruiterEmail,
            Long companyId,
            JobCreateRequest request
    );

    JobResponse updateJob(
            String recruiterEmail,
            Long companyId,
            Long jobId,
            JobCreateRequest request
    );

    JobResponse getCompanyJob(String email, Long companyId, Long jobId);

    JobResponse closeJob(
            String recruiterEmail,
            Long companyId,
            Long jobId
    );

    JobResponse publishJob(
            String recruiterEmail,
            Long companyId,
            Long jobId
    );

    Page<JobResponse> getCompanyJobs(
            String recruiterEmail,
            Long companyId,
            int page,
            int size
    );

    Page<JobResponse> getPublishedJobsByCompany(
            Long companyId,
            int page,
            int size
    );

    Page<JobResponse> filterJobs(
            JobFilterParams params
    );

    JobResponse getJobById(
            Long id
    );

    void deleteJob(
            String recruiterEmail,
            Long companyId,
            Long jobId
    );
}