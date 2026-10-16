package com.example.jobportal.controller;

import com.example.jobportal.dto.response.ApiResponse;
import com.example.jobportal.dto.response.HomeStatsResponse;
import com.example.jobportal.service.PublicHomeService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/home")
@RequiredArgsConstructor
public class PublicHomeController {

    private final PublicHomeService publicHomeService;

    @GetMapping("/stats")
    public ResponseEntity<
            ApiResponse<HomeStatsResponse>
            > getHomeStats() {

        return ResponseEntity.ok(
                ApiResponse.success(
                        publicHomeService
                                .getHomeStats()
                )
        );
    }
}