package com.example.jobportal.dto.response;

import com.example.jobportal.entity.NotificationType;
import lombok.*;

import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class NotificationResponse {
    private Long id;
    private String title;
    private String content;
    private NotificationType type;
    private Long referenceId;
    private String referenceUrl;
    private Boolean isRead;
    private LocalDateTime createdAt;
}
