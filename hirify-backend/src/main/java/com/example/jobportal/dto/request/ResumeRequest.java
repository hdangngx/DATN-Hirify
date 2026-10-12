package com.example.jobportal.dto.request;

import jakarta.validation.constraints.NotBlank;
import lombok.Data;

@Data
public class ResumeRequest {
    @NotBlank(message = "Tiêu đề CV không được để trống")
    private String title;

    @NotBlank(message = "Đường dẫn file CV không được để trống")
    private String fileUrl;

    private Boolean isDefault;
}