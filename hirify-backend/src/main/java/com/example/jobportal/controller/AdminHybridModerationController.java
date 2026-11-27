package com.example.jobportal.controller;

import com.example.jobportal.dto.response.ApiResponse;
import com.example.jobportal.service.HybridModerationService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/admin/moderation/jobs/{jobId}/hybrid")
@RequiredArgsConstructor
public class AdminHybridModerationController {
    private final HybridModerationService service;

    @GetMapping
    public ApiResponse<HybridModerationService.View> latest(@PathVariable Long jobId) {
        return ApiResponse.success(service.latest(jobId));
    }

    @PostMapping
    public ApiResponse<HybridModerationService.View> analyze(@PathVariable Long jobId) {
        return ApiResponse.success(service.analyzePendingJob(jobId));
    }
}
