package com.example.jobportal.service;

import com.example.jobportal.dto.request.CompanyDTO;
import com.example.jobportal.dto.request.JobCreateRequest;
import com.example.jobportal.dto.request.JobFilterParams;
import com.example.jobportal.dto.response.JobResponse;
import org.springframework.data.domain.Page;

public interface JobService {
    // 1. Quản lý công ty (Recruiter)
    CompanyDTO getMyCompany(String recruiterEmail);
    CompanyDTO updateMyCompany(String recruiterEmail, CompanyDTO companyDTO);

    // 2. Quản lý Tin tuyển dụng (Recruiter)
    JobResponse createJob(String recruiterEmail, JobCreateRequest request);
    JobResponse updateJob(String recruiterEmail, Long jobId, JobCreateRequest request);
    JobResponse closeJob(String recruiterEmail, Long jobId);
    JobResponse publishJob(String recruiterEmail, Long jobId);
    Page<JobResponse> getMyJobs(String recruiterEmail, int page, int size);

    // 3. Public APIs (Tìm kiếm & Lọc Job)
    Page<JobResponse> filterJobs(JobFilterParams params);
    JobResponse getJobById(Long id);
}