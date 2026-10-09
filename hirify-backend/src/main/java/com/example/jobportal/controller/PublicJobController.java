package com.example.jobportal.controller;

import com.example.jobportal.dto.request.JobFilterParams;
import com.example.jobportal.dto.response.ApiResponse;
import com.example.jobportal.dto.response.JobResponse;
import com.example.jobportal.service.JobService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/jobs")
@RequiredArgsConstructor
public class PublicJobController {

    private final JobService jobService;

    // API Tìm kiếm & Lọc Job đa tiêu chí (Công khai)
    @GetMapping
    public ResponseEntity<ApiResponse<Page<JobResponse>>> filterJobs(JobFilterParams params) {
        Page<JobResponse> jobs = jobService.filterJobs(params);
        return ResponseEntity.ok(ApiResponse.success(jobs));
    }

    // Xem chi tiết công việc theo ID (Công khai)
    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<JobResponse>> getJobById(@PathVariable Long id) {
        JobResponse job = jobService.getJobById(id);
        return ResponseEntity.ok(ApiResponse.success(job));
    }
}