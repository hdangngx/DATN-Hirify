package com.example.jobportal.controller;

import com.example.jobportal.dto.request.CandidateProfileRequest;
import com.example.jobportal.dto.request.ResumeRequest;
import com.example.jobportal.dto.response.ApiResponse;
import com.example.jobportal.dto.response.CandidateProfileResponse;
import com.example.jobportal.dto.response.CvParsedDataResponse;
import com.example.jobportal.dto.response.ResumeResponse;
import com.example.jobportal.dto.response.SkillResponse;
import com.example.jobportal.security.UserPrincipal;
import com.example.jobportal.service.CandidateService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

@RestController
@RequestMapping("/api/v1/candidate")
@RequiredArgsConstructor
public class CandidateController {

    private final CandidateService candidateService;

    @GetMapping("/profile")
    public ResponseEntity<ApiResponse<CandidateProfileResponse>> getProfile(
            @AuthenticationPrincipal UserPrincipal userPrincipal) {
        CandidateProfileResponse profile = candidateService.getMyProfile(userPrincipal.getUsername());
        return ResponseEntity.ok(ApiResponse.success(profile));
    }

    @PutMapping("/profile")
    public ResponseEntity<ApiResponse<CandidateProfileResponse>> updateProfile(
            @AuthenticationPrincipal UserPrincipal userPrincipal,
            @RequestBody CandidateProfileRequest request) {
        CandidateProfileResponse profile = candidateService.updateMyProfile(userPrincipal.getUsername(), request);
        return ResponseEntity.ok(ApiResponse.success("Cập nhật hồ sơ thành công", profile));
    }

    @PostMapping("/resumes")
    public ResponseEntity<ApiResponse<ResumeResponse>> createResume(
            @AuthenticationPrincipal UserPrincipal userPrincipal,
            @Valid @RequestBody ResumeRequest request) {
        ResumeResponse resume = candidateService.createResume(userPrincipal.getUsername(), request);
        return ResponseEntity.ok(ApiResponse.success("Thêm CV thành công", resume));
    }

    @PostMapping(
        value = "/resumes/upload",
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

    @GetMapping("/resumes")
    public ResponseEntity<ApiResponse<List<ResumeResponse>>> getMyResumes(
            @AuthenticationPrincipal UserPrincipal userPrincipal) {
        List<ResumeResponse> resumes = candidateService.getMyResumes(userPrincipal.getUsername());
        return ResponseEntity.ok(ApiResponse.success(resumes));
    }

    @PutMapping("/resumes/{id}")
    public ResponseEntity<ApiResponse<ResumeResponse>> updateResume(
            @AuthenticationPrincipal UserPrincipal userPrincipal,
            @PathVariable Long id,
            @Valid @RequestBody ResumeRequest request) {
        ResumeResponse resume = candidateService.updateResume(userPrincipal.getUsername(), id, request);
        return ResponseEntity.ok(ApiResponse.success("Cập nhật CV thành công", resume));
    }

    @DeleteMapping("/resumes/{id}")
    public ResponseEntity<ApiResponse<Void>> deleteResume(
            @AuthenticationPrincipal UserPrincipal userPrincipal,
            @PathVariable Long id) {
        candidateService.deleteResume(userPrincipal.getUsername(), id);
        return ResponseEntity.ok(ApiResponse.success("Xóa CV thành công", null));
    }

    @GetMapping("/skills")
    public ResponseEntity<ApiResponse<List<SkillResponse>>> getAllSkills() {
        List<SkillResponse> skills = candidateService.getAllSkills();
        return ResponseEntity.ok(ApiResponse.success(skills));
    }

    @PostMapping("/resumes/{id}/parse")
    public ResponseEntity<ApiResponse<CvParsedDataResponse>> parseResume(
            @AuthenticationPrincipal UserPrincipal userPrincipal,
            @PathVariable Long id
    ) {
        CvParsedDataResponse parsedData = candidateService.parseResumeById(userPrincipal.getUsername(), id);
        return ResponseEntity.ok(ApiResponse.success("Phân tích dữ liệu CV thành công", parsedData));
    }

    @PostMapping("/profile/auto-fill-from-cv/{resumeId}")
    public ResponseEntity<ApiResponse<CandidateProfileResponse>> autoFillProfileFromCv(
            @AuthenticationPrincipal UserPrincipal userPrincipal,
            @PathVariable Long resumeId
    ) {
        CandidateProfileResponse profile = candidateService.autoFillProfileFromCv(
                userPrincipal.getUsername(),
                resumeId
        );
        return ResponseEntity.ok(ApiResponse.success("Tự động cập nhật hồ sơ từ CV thành công", profile));
    }
}