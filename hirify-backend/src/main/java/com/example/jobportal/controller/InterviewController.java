package com.example.jobportal.controller;

import com.example.jobportal.dto.request.InterviewScheduleRequest;
import com.example.jobportal.dto.response.ApiResponse;
import com.example.jobportal.dto.response.InterviewResponse;
import com.example.jobportal.entity.InterviewStatus;
import com.example.jobportal.security.UserPrincipal;
import com.example.jobportal.service.InterviewService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1")
@RequiredArgsConstructor
public class InterviewController {

    private final InterviewService interviewService;

    // 1. Recruiter lên lịch phỏng vấn cho ứng viên
    @PostMapping("/recruiter/companies/{companyId}/applications/{applicationId}/interview")
    public ResponseEntity<ApiResponse<InterviewResponse>> scheduleInterview(
            @AuthenticationPrincipal UserPrincipal userPrincipal,
            @PathVariable Long companyId,
            @PathVariable Long applicationId,
            @Valid @RequestBody InterviewScheduleRequest request
    ) {
        InterviewResponse response = interviewService.scheduleInterview(
                userPrincipal.getUsername(),
                companyId,
                applicationId,
                request
        );
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("Lên lịch phỏng vấn và gửi thư mời thành công!", response));
    }

    // 2. Recruiter xem danh sách phỏng vấn của công ty
    @GetMapping("/recruiter/companies/{companyId}/interviews")
    public ResponseEntity<ApiResponse<List<InterviewResponse>>> getCompanyInterviews(
            @AuthenticationPrincipal UserPrincipal userPrincipal,
            @PathVariable Long companyId
    ) {
        List<InterviewResponse> list = interviewService.getCompanyInterviews(
                userPrincipal.getUsername(),
                companyId
        );
        return ResponseEntity.ok(ApiResponse.success(list));
    }

    // 3. Candidate xem các lịch phỏng vấn của mình
    @GetMapping("/candidate/interviews")
    public ResponseEntity<ApiResponse<List<InterviewResponse>>> getCandidateInterviews(
            @AuthenticationPrincipal UserPrincipal userPrincipal
    ) {
        List<InterviewResponse> list = interviewService.getCandidateInterviews(userPrincipal.getUsername());
        return ResponseEntity.ok(ApiResponse.success(list));
    }

    // 4. Lấy lịch phỏng vấn mới nhất theo applicationId
    @GetMapping("/applications/{applicationId}/interview")
    public ResponseEntity<ApiResponse<InterviewResponse>> getInterviewByApplication(
            @AuthenticationPrincipal UserPrincipal userPrincipal,
            @PathVariable Long applicationId
    ) {
        InterviewResponse response = interviewService.getLatestInterviewByApplication(userPrincipal.getUsername(), applicationId);
        return ResponseEntity.ok(ApiResponse.success(response));
    }

    // 5. Cập nhật trạng thái buổi phỏng vấn
    @PatchMapping("/recruiter/companies/{companyId}/interviews/{interviewId}/status")
    public ResponseEntity<ApiResponse<InterviewResponse>> updateStatus(
            @AuthenticationPrincipal UserPrincipal userPrincipal,
            @PathVariable Long companyId,
            @PathVariable Long interviewId,
            @RequestParam InterviewStatus status
    ) {
        InterviewResponse response = interviewService.updateInterviewStatus(
                userPrincipal.getUsername(),
                companyId,
                interviewId,
                status
        );
        return ResponseEntity.ok(ApiResponse.success("Cập nhật trạng thái phỏng vấn thành công!", response));
    }
}
