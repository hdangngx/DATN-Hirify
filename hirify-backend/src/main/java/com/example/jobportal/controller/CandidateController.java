package com.example.jobportal.controller;

import com.example.jobportal.dto.request.CandidateProfileRequest;
import com.example.jobportal.dto.request.CvProfileReviewRequest;
import com.example.jobportal.dto.request.ResumeRequest;
import com.example.jobportal.dto.response.ApiResponse;
import com.example.jobportal.dto.response.CandidateProfileResponse;
import com.example.jobportal.dto.response.CvParsedDataResponse;
import com.example.jobportal.dto.response.JobRecommendationResponse;
import com.example.jobportal.dto.response.ResumeResponse;
import com.example.jobportal.dto.response.SkillResponse;
import com.example.jobportal.security.UserPrincipal;
import com.example.jobportal.service.AiJobMatchingService;
import com.example.jobportal.service.CandidateService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

@RestController
@RequestMapping("/api/v1")
@RequiredArgsConstructor
public class CandidateController {

    private final CandidateService candidateService;
    private final AiJobMatchingService aiJobMatchingService;

    @GetMapping("/candidate/profile")
    public ResponseEntity<ApiResponse<CandidateProfileResponse>> getProfile(
            @AuthenticationPrincipal UserPrincipal userPrincipal) {
        CandidateProfileResponse profile = candidateService.getMyProfile(userPrincipal.getUsername());
        return ResponseEntity.ok(ApiResponse.success(profile));
    }

    @PutMapping("/candidate/profile")
    public ResponseEntity<ApiResponse<CandidateProfileResponse>> updateProfile(
            @AuthenticationPrincipal UserPrincipal userPrincipal,
            @Valid @RequestBody CandidateProfileRequest request) {
        CandidateProfileResponse profile = candidateService.updateMyProfile(userPrincipal.getUsername(), request);
        return ResponseEntity.ok(ApiResponse.success("Cập nhật hồ sơ thành công", profile));
    }

    @PostMapping("/candidate/resumes")
    public ResponseEntity<ApiResponse<ResumeResponse>> createResume(
            @AuthenticationPrincipal UserPrincipal userPrincipal,
            @Valid @RequestBody ResumeRequest request) {
        ResumeResponse resume = candidateService.createResume(userPrincipal.getUsername(), request);
        return ResponseEntity.ok(ApiResponse.success("Thêm CV thành công", resume));
    }

    @PostMapping(
        value = "/candidate/resumes/upload",
        consumes = MediaType.MULTIPART_FORM_DATA_VALUE
    )
    public ResponseEntity<ApiResponse<ResumeResponse>> uploadResume(
            @AuthenticationPrincipal UserPrincipal userPrincipal,
            @RequestParam String title,
            @RequestParam(defaultValue = "false") Boolean isDefault,
            @RequestPart("file") MultipartFile file
    ) {
        ResumeResponse resume = candidateService.uploadResume(
            userPrincipal.getUsername(),
            title,
            isDefault,
            file
        );
        return ResponseEntity.ok(ApiResponse.success("Tải CV lên thành công", resume));
    }

    @GetMapping("/candidate/resumes")
    public ResponseEntity<ApiResponse<List<ResumeResponse>>> getMyResumes(
            @AuthenticationPrincipal UserPrincipal userPrincipal) {
        List<ResumeResponse> resumes = candidateService.getMyResumes(userPrincipal.getUsername());
        return ResponseEntity.ok(ApiResponse.success(resumes));
    }

    @PutMapping("/candidate/resumes/{id}")
    public ResponseEntity<ApiResponse<ResumeResponse>> updateResume(
            @AuthenticationPrincipal UserPrincipal userPrincipal,
            @PathVariable Long id,
            @Valid @RequestBody ResumeRequest request) {
        ResumeResponse resume = candidateService.updateResume(userPrincipal.getUsername(), id, request);
        return ResponseEntity.ok(ApiResponse.success("Cập nhật CV thành công", resume));
    }

    @DeleteMapping("/candidate/resumes/{id}")
    public ResponseEntity<ApiResponse<Void>> deleteResume(
            @AuthenticationPrincipal UserPrincipal userPrincipal,
            @PathVariable Long id) {
        candidateService.deleteResume(userPrincipal.getUsername(), id);
        return ResponseEntity.ok(ApiResponse.success("Xóa CV thành công", null));
    }

    @GetMapping("/candidate/skills")
    public ResponseEntity<ApiResponse<List<SkillResponse>>> getAllSkills() {
        List<SkillResponse> skills = candidateService.getAllSkills();
        return ResponseEntity.ok(ApiResponse.success(skills));
    }

    @PostMapping("/candidate/resumes/{id}/parse")
    public ResponseEntity<ApiResponse<CvParsedDataResponse>> parseResume(
            @AuthenticationPrincipal UserPrincipal userPrincipal,
            @PathVariable Long id
    ) {
        CvParsedDataResponse parsedData = candidateService.parseResumeById(userPrincipal.getUsername(), id);
        return ResponseEntity.ok(ApiResponse.success("Phân tích dữ liệu CV thành công", parsedData));
    }

    @GetMapping("/candidate/resumes/{id}/parsed-data")
    public ResponseEntity<ApiResponse<CvParsedDataResponse>> getSavedParsedResume(
            @AuthenticationPrincipal UserPrincipal userPrincipal,
            @PathVariable Long id
    ) {
        CvParsedDataResponse parsedData = candidateService.getSavedParsedResume(userPrincipal.getUsername(), id);
        return ResponseEntity.ok(ApiResponse.success(parsedData));
    }

    @PostMapping("/candidate/profile/auto-fill-from-cv/{resumeId}")
    public ResponseEntity<ApiResponse<CandidateProfileResponse>> autoFillProfileFromCv(
            @AuthenticationPrincipal UserPrincipal userPrincipal,
            @PathVariable Long resumeId,
            @RequestBody(required = false) CvProfileReviewRequest request
    ) {
        CandidateProfileResponse profile = (request != null)
                ? candidateService.applyReviewedCvToProfile(userPrincipal.getUsername(), resumeId, request)
                : candidateService.autoFillProfileFromCv(userPrincipal.getUsername(), resumeId);
        return ResponseEntity.ok(ApiResponse.success("Cập nhật hồ sơ từ CV thành công", profile));
    }

    // =========================================================================
    // 2.1. ENDPOINT GỢI Ý VIỆC LÀM DÀNH RIÊNG CHO ỨNG VIÊN ĐĂNG NHẬP
    //      (Hỗ trợ cả đường dẫn chuẩn /candidate/recommendations và alias cũ /recommendations)
    // =========================================================================

    /**
     * GET /api/v1/candidate/recommendations (alias: /api/v1/recommendations)
     * Lấy danh sách tin tuyển dụng được AI phân tích & gợi ý cho Ứng viên đang đăng nhập
     */
    @GetMapping({"/candidate/recommendations", "/recommendations"})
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

    /**
     * GET /api/v1/candidate/recommendations/jobs/{jobId} (alias: /api/v1/recommendations/jobs/{jobId})
     * Xem phân tích chi tiết điểm số phù hợp với 1 công việc cụ thể
     */
    @GetMapping({"/candidate/recommendations/jobs/{jobId}", "/recommendations/jobs/{jobId}"})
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