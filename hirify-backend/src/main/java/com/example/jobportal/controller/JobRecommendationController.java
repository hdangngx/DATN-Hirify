package com.example.jobportal.controller;

import com.example.jobportal.dto.response.ApiResponse;
import com.example.jobportal.dto.response.JobRecommendationResponse;
import com.example.jobportal.security.UserPrincipal;
import com.example.jobportal.service.AiJobMatchingService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/recommendations")
@RequiredArgsConstructor
public class JobRecommendationController {

    private final AiJobMatchingService aiJobMatchingService;

    // GET /api/v1/candidate/recommendations: Lấy danh sách tin tuyển dụng gợi ý AI
    @GetMapping
    public ResponseEntity<ApiResponse<Page<JobRecommendationResponse>>> getRecommendedJobs(
            @AuthenticationPrincipal UserPrincipal userPrincipal,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size
    ) {
        Page<JobRecommendationResponse> recommendations = aiJobMatchingService.getRecommendedJobs(
            userPrincipal.getUsername(),
            page,
            size
        );
        return ResponseEntity.ok(ApiResponse.success("Lấy danh sách việc làm gợi ý AI thành công", recommendations));
    }

    // GET /api/v1/candidate/recommendations/jobs/{jobId}: Phân tích chi tiết khớp việc làm theo ID
    @GetMapping("/jobs/{jobId}")
    public ResponseEntity<ApiResponse<JobRecommendationResponse>> getJobMatchDetail(
            @AuthenticationPrincipal UserPrincipal userPrincipal,
            @PathVariable Long jobId
    ) {
        JobRecommendationResponse matchDetail = aiJobMatchingService.getJobMatchDetail(
            userPrincipal.getUsername(),
            jobId
        );
        return ResponseEntity.ok(ApiResponse.success("Phân tích điểm phù hợp công việc thành công", matchDetail));
    }
}