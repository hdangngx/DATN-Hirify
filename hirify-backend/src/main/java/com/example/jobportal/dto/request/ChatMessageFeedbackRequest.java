package com.example.jobportal.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ChatMessageFeedbackRequest {

    @NotBlank(message = "Loại đánh giá không được để trống")
    @Pattern(regexp = "^(GOOD|BAD)$", message = "Loại đánh giá chỉ chấp nhận GOOD hoặc BAD")
    private String feedback;

    @Size(max = 1000, message = "Ghi chú lý do tối đa 1000 ký tự")
    private String note;
}