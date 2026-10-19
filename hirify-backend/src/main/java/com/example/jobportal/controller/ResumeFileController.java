package com.example.jobportal.controller;

import com.example.jobportal.dto.response.ResumeFileResponse;
import com.example.jobportal.service.CandidateService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import com.example.jobportal.security.UserPrincipal;
import org.springframework.security.core.annotation.AuthenticationPrincipal;

import java.nio.charset.StandardCharsets;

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
        ResumeFileResponse file = candidateService.getResumeFile(
        storedFileName,
        userPrincipal.getUsername()
);

        MediaType mediaType;

        try {
            mediaType = MediaType.parseMediaType(
                    file.getContentType()
            );
        } catch (Exception ignored) {
            mediaType = MediaType.APPLICATION_PDF;
        }

        ContentDisposition disposition =
                ContentDisposition.inline()
                        .filename(
                                file.getFileName(),
                                StandardCharsets.UTF_8
                        )
                        .build();

        return ResponseEntity.ok()
                .contentType(mediaType)
                .header(
                        HttpHeaders.CONTENT_DISPOSITION,
                        disposition.toString()
                )
                .body(file.getResource());
    }
}
