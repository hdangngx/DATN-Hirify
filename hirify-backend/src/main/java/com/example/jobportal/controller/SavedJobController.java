package com.example.jobportal.controller;

import com.example.jobportal.dto.response.ApiResponse;
import com.example.jobportal.entity.Job;
import com.example.jobportal.entity.JobStatus;
import com.example.jobportal.entity.SavedJob;
import com.example.jobportal.exception.BadRequestException;
import com.example.jobportal.exception.ResourceNotFoundException;
import com.example.jobportal.repository.JobRepository;
import com.example.jobportal.repository.SavedJobRepository;
import com.example.jobportal.repository.UserRepository;
import com.example.jobportal.security.UserPrincipal;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/candidate/saved-jobs")
@RequiredArgsConstructor
@PreAuthorize("hasAuthority('ROLE_CANDIDATE')")
public class SavedJobController {

    private final SavedJobRepository savedJobRepository;
    private final JobRepository jobRepository;
    private final UserRepository userRepository;

    @GetMapping
    @Transactional(readOnly = true)
    public ResponseEntity<ApiResponse<List<Long>>> list(@AuthenticationPrincipal UserPrincipal principal) {
        List<Long> ids = savedJobRepository.findByUserIdOrderByIdDesc(principal.getId())
                .stream()
                .map(saved -> saved.getJob().getId())
                .toList();
        return ResponseEntity.ok(ApiResponse.success(ids));
    }

    @PostMapping("/{jobId}")
    @Transactional
    public ResponseEntity<ApiResponse<Void>> save(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long jobId) {
        Job job = jobRepository.findById(jobId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy việc làm."));
        if (job.getStatus() != JobStatus.PUBLISHED) {
            throw new BadRequestException("Chỉ có thể lưu tin tuyển dụng đang được xuất bản.");
        }

        if (!savedJobRepository.existsByUserIdAndJobId(principal.getId(), jobId)) {
            SavedJob entry = SavedJob.builder()
                    .user(userRepository.getReferenceById(principal.getId()))
                    .job(job)
                    .build();
            savedJobRepository.save(entry);
        }
        return ResponseEntity.ok(ApiResponse.success("Đã lưu việc làm", null));
    }

    @DeleteMapping("/{jobId}")
    @Transactional
    public ResponseEntity<ApiResponse<Void>> unsave(
            @AuthenticationPrincipal UserPrincipal principal,
            @PathVariable Long jobId) {
        savedJobRepository.deleteByUserIdAndJobId(principal.getId(), jobId);
        return ResponseEntity.ok(ApiResponse.success("Đã bỏ lưu việc làm", null));
    }
}
