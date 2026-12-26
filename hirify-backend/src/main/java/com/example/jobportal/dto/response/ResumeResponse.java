package com.example.jobportal.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ResumeResponse {
    private Long id;
    private String title;
    private String fileUrl;
    private String originalFileName;
    private String contentType;
    private Long fileSize;
    private Boolean isDefault;
    private String extractedText;  // Bổ sung
    private CvParsedDataResponse parsedData; // Kết quả phân tích AI đã lưu theo CV
    private String parsingStatus;  // Bổ sung
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}