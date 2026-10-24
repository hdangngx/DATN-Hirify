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

import java.util.Base64;
import java.util.Map;

@RestController
@RequestMapping("/api/v1/resumes")
@RequiredArgsConstructor
@SuppressWarnings("null")
public class ResumeFileController {

    private final CandidateService candidateService;

    @GetMapping("/files/{storedFileName:.+}")
    public ResponseEntity<?> getResumeFile(
            @PathVariable String storedFileName,
            @RequestParam(value = "base64", defaultValue = "false") boolean base64,
            @AuthenticationPrincipal UserPrincipal userPrincipal
    ) {
        if (userPrincipal == null) {
            throw new UnauthorizedException("Chưa đăng nhập hoặc phiên làm việc không hợp lệ.");
        }

        String lookupFileName = (storedFileName != null && !storedFileName.endsWith(".pdf"))
                ? storedFileName + ".pdf"
                : storedFileName;

        ResumeFileResponse file = candidateService.getResumeFile(
                lookupFileName,
                userPrincipal.getUsername()
        );

        MediaType mediaType;
        try {
            mediaType = MediaType.parseMediaType(file.getContentType());
        } catch (Exception ignored) {
            mediaType = MediaType.APPLICATION_PDF;
        }

        // Chế độ Base64 JSON: Tránh bị các extension download như IDM trên Windows chặn file nhị phân
        if (base64) {
            try (var is = file.getResource().getInputStream()) {
                byte[] bytes = is.readAllBytes();
                String base64Data = Base64.getEncoder().encodeToString(bytes);
                return ResponseEntity.ok(Map.of(
                        "base64", base64Data,
                        "fileName", file.getFileName(),
                        "contentType", mediaType.toString()
                ));
            } catch (Exception e) {
                return ResponseEntity.internalServerError().body("Không thể đọc tệp CV.");
            }
        }

        ContentDisposition disposition = ContentDisposition.inline()
                .filename(file.getFileName())
                .build();

        return ResponseEntity.ok()
                .contentType(mediaType)
                .header(HttpHeaders.CONTENT_DISPOSITION, disposition.toString())
                .body(file.getResource());
    }
}