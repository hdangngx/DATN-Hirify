package com.example.jobportal.controller;

import com.example.jobportal.dto.request.JobCreateRequest;
import com.example.jobportal.dto.response.ApiResponse;
import com.example.jobportal.dto.response.CandidateRecommendationResponse;
import com.example.jobportal.dto.response.JobResponse;
import com.example.jobportal.security.UserPrincipal;
import com.example.jobportal.service.AiJobMatchingService;
import com.example.jobportal.service.JobService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/recruiter")
@RequiredArgsConstructor
public class RecruiterController {

    private final JobService jobService;
    private final AiJobMatchingService aiJobMatchingService;

    // 1. GET /api/v1/recruiter/companies/{companyId}/jobs Lấy danh sách tin tuyển dụng của công ty
    @GetMapping("/companies/{companyId}/jobs")
    public ResponseEntity<ApiResponse<Page<JobResponse>>> getCompanyJobs(
            @AuthenticationPrincipal UserPrincipal userPrincipal,
            @PathVariable Long companyId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size
    ) {
        Page<JobResponse> jobs = jobService.getCompanyJobs(
                userPrincipal.getUsername(),
                companyId,
                page,
                size
        );
        return ResponseEntity.ok(ApiResponse.success(jobs));
    }

    @GetMapping("/companies/{companyId}/jobs/{jobId}")
    public ResponseEntity<ApiResponse<JobResponse>> getCompanyJob(
            @AuthenticationPrincipal UserPrincipal principal, @PathVariable Long companyId, @PathVariable Long jobId) {
        return ResponseEntity.ok(ApiResponse.success(jobService.getCompanyJob(principal.getUsername(), companyId, jobId)));
    }

    // 2. POST /api/v1/recruiter/companies/{companyId}/jobs Tạo tin tuyển dụng mới
    @PostMapping("/companies/{companyId}/jobs")
    public ResponseEntity<ApiResponse<JobResponse>> createJob(
            @AuthenticationPrincipal UserPrincipal userPrincipal,
            @PathVariable Long companyId,
            @Valid @RequestBody JobCreateRequest request
    ) {
        JobResponse job = jobService.createJob(
                userPrincipal.getUsername(),
                companyId,
                request
        );
        return ResponseEntity.ok(
                ApiResponse.success(
                        "Tạo tin tuyển dụng thành công",
                        job
                )
        );
    }

    // 3. PUT /api/v1/recruiter/companies/{companyId}/jobs/{jobId} Cập nhật tin tuyển dụng
    @PutMapping("/companies/{companyId}/jobs/{jobId}")
    public ResponseEntity<ApiResponse<JobResponse>> updateJob(
            @AuthenticationPrincipal UserPrincipal userPrincipal,
            @PathVariable Long companyId,
            @PathVariable Long jobId,
            @Valid @RequestBody JobCreateRequest request
    ) {
        JobResponse job = jobService.updateJob(
                userPrincipal.getUsername(),
                companyId,
                jobId,
                request
        );
        return ResponseEntity.ok(
                ApiResponse.success(
                        "Cập nhật bài đăng thành công",
                        job
                )
        );
    }

    // 4. PATCH /api/v1/recruiter/companies/{companyId}/jobs/{jobId}/close Đóng tin tuyển dụng
    @PatchMapping("/companies/{companyId}/jobs/{jobId}/close")
    public ResponseEntity<ApiResponse<JobResponse>> closeJob(
            @AuthenticationPrincipal UserPrincipal userPrincipal,
            @PathVariable Long companyId,
            @PathVariable Long jobId
    ) {
        JobResponse job = jobService.closeJob(
                userPrincipal.getUsername(),
                companyId,
                jobId
        );
        return ResponseEntity.ok(
                ApiResponse.success(
                        "Đã đóng tin tuyển dụng",
                        job
                )
        );
    }

    // 5. PATCH /api/v1/recruiter/companies/{companyId}/jobs/{jobId}/publish Mở lại tin tuyển dụng
    @PatchMapping("/companies/{companyId}/jobs/{jobId}/publish")
    public ResponseEntity<ApiResponse<JobResponse>> publishJob(
            @AuthenticationPrincipal UserPrincipal userPrincipal,
            @PathVariable Long companyId,
            @PathVariable Long jobId
    ) {
        JobResponse job = jobService.publishJob(
                userPrincipal.getUsername(),
                companyId,
                jobId
        );
        return ResponseEntity.ok(
                ApiResponse.success(
                        "Đã gửi lại tin tuyển dụng để kiểm duyệt",
                        job
                )
        );
    }

    // 6. DELETE /api/v1/recruiter/companies/{companyId}/jobs/{jobId} Xóa tin tuyển dụng
    @DeleteMapping("/companies/{companyId}/jobs/{jobId}")
    public ResponseEntity<ApiResponse<Void>> deleteJob(
            @AuthenticationPrincipal UserPrincipal userPrincipal,
            @PathVariable Long companyId,
            @PathVariable Long jobId
    ) {
        jobService.deleteJob(userPrincipal.getUsername(), companyId, jobId);
        return ResponseEntity.ok(
                ApiResponse.success(
                        "Xóa tin tuyển dụng thành công",
                        null
                )
        );
    }

    // 7. GET /api/v1/recruiter/companies/{companyId}/jobs/{jobId}/recommended-candidates
    // Gợi ý danh sách Ứng viên phù hợp cho 1 bài đăng tuyển dụng cụ thể
    @GetMapping("/companies/{companyId}/jobs/{jobId}/recommended-candidates")
    public ResponseEntity<ApiResponse<Page<CandidateRecommendationResponse>>> getRecommendedCandidatesForJob(
            @AuthenticationPrincipal UserPrincipal userPrincipal,
            @PathVariable Long companyId,
            @PathVariable Long jobId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) Integer minScore
    ) {
        Page<CandidateRecommendationResponse> recommendations = aiJobMatchingService.getRecommendedCandidatesForJob(
                userPrincipal.getUsername(),
                companyId,
                jobId,
                page,
                size,
                keyword,
                minScore
        );
        return ResponseEntity.ok(
                ApiResponse.success(
                        "Lấy danh sách ứng viên gợi ý AI theo tin tuyển dụng thành công",
                        recommendations
                )
        );
    }

    // 8. GET /api/v1/recruiter/companies/{companyId}/recommended-candidates
    // Gợi ý danh sách Ứng viên cho "Tất cả bài đăng tuyển dụng" của công ty
    @GetMapping("/companies/{companyId}/recommended-candidates")
    public ResponseEntity<ApiResponse<Page<CandidateRecommendationResponse>>> getAllRecommendedCandidates(
            @AuthenticationPrincipal UserPrincipal userPrincipal,
            @PathVariable Long companyId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) Integer minScore
    ) {
        Page<CandidateRecommendationResponse> recommendations = aiJobMatchingService.getRecommendedCandidatesForJob(
                userPrincipal.getUsername(),
                companyId,
                null,
                page,
                size,
                keyword,
                minScore
        );
        return ResponseEntity.ok(
                ApiResponse.success(
                        "Lấy danh sách tất cả ứng viên gợi ý AI thành công",
                        recommendations
                )
        );
    }
}