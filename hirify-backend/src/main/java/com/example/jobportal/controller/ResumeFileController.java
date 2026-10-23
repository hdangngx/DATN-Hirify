package com.example.jobportal.controller;

import com.example.jobportal.dto.response.ResumeFileResponse;
import com.example.jobportal.exception.UnauthorizedException;
import com.example.jobportal.security.UserPrincipal;
import com.example.jobportal.service.CandidateService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/resumes")
@RequiredArgsConstructor
@SuppressWarnings("null")
public class ResumeFileController {

    private final CandidateService candidateService;

    @GetMapping("/files/{storedFileName:.+}")
    public ResponseEntity<?> getResumeFile(
            @PathVariable String storedFileName,
            @AuthenticationPrincipal UserPrincipal userPrincipal
    ) {
        if (userPrincipal == null) {
            throw new UnauthorizedException("Chưa đăng nhập hoặc phiên làm việc không hợp lệ.");
        }

        ResumeFileResponse file = candidateService.getResumeFile(
                storedFileName,
                userPrincipal.getUsername()
        );

        MediaType mediaType;
        try {
            mediaType = MediaType.parseMediaType(file.getContentType());
        } catch (Exception ignored) {
            mediaType = MediaType.APPLICATION_PDF;
        }

        // SỬA TẠI ĐÂY: Dùng .filename(file.getFileName()) thay vì truyền thêm StandardCharsets.UTF_8
        ContentDisposition disposition = ContentDisposition.inline()
                .filename(file.getFileName())
                .build();

        return ResponseEntity.ok()
                .contentType(mediaType)
                .header(HttpHeaders.CONTENT_DISPOSITION, disposition.toString())
                .body(file.getResource());
    }
}