package com.example.jobportal.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class AdminChatLogResponse {
    private Long id;
    private Long userId;
    private String userFullName;
    private String userEmail;
    private String userRole;
    private String title;
    private List<Map<String, String>> messages;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}